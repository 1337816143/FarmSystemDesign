"""Original launcher isolation and loopback HTTP contracts; does not run the original solver."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer
from unittest.mock import patch, Mock
from urllib.request import Request, urlopen
from urllib.error import HTTPError
import importlib.util
import json
import tempfile
import threading
import unittest

ROOT = Path(__file__).resolve().parents[1]


def module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    value = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(value)
    return value


service = module('farmsteps_launcher', ROOT / 'tools/farmsteps/service.py')
prepare = module('farmsteps_prepare', ROOT / 'tools/prepare-farmsteps.py')
http = module('farmsteps_http', ROOT / 'tools/serve.py')


class FarmStepsLocalTests(unittest.TestCase):
    def test_private_copy_preserves_original_and_refuses_overwrite(self):
        with tempfile.TemporaryDirectory() as temp:
            source, target = Path(temp) / 'source', Path(temp) / 'runtime'
            for name in ['Bin/FarmSTEPS.exe', 'Input/ROTAT.mdb', 'Input/DE.mdb']:
                p = source / name
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(b'original fixture, not executable')
            ini = source / 'Bin/applConfig.FarmSTEPS.ini'
            ini.write_text('<init><element><name>InputDirectoryPath</name><value /></element></init>', encoding='utf-8')
            before = ini.read_bytes()
            prepare.prepare(source, target)
            self.assertEqual(ini.read_bytes(), before)
            self.assertEqual((target / 'Input/ROTAT.mdb').read_bytes(), (source / 'Input/ROTAT.mdb').read_bytes())
            self.assertIn(str(target / 'Input'), (target / 'Bin/applConfig.FarmSTEPS.ini').read_text(encoding='utf-8'))
            with self.assertRaises(ValueError):
                prepare.prepare(source, target)

    def test_launcher_has_no_user_supplied_command_and_reuses_its_own_process(self):
        launcher = service.FarmStepsService(ROOT / '.data-cache/test-not-existing')
        process = Mock(pid=1234)
        process.poll.return_value = None
        with patch.object(launcher, 'ready', return_value=True), patch.object(service.subprocess, 'Popen', return_value=process) as start:
            self.assertEqual(launcher.dispatch('launch', {})['pid'], 1234)
            launcher.dispatch('launch', {})
            self.assertEqual(start.call_count, 1)
            self.assertEqual(Path(start.call_args.args[0][0]).name, 'FarmSTEPS.exe')
            for action, body in [('launch', {'command': 'anything'}), ('launch', None), ('unknown', {})]:
                with self.assertRaises(ValueError):
                    launcher.dispatch(action, body)

    def test_http_refuses_cross_origin_or_foreign_host_before_launch(self):
        with tempfile.TemporaryDirectory() as directory:
            server = ThreadingHTTPServer(('127.0.0.1', 0), partial(http.FarmRequestHandler, directory=directory))
            server.farmsteps_service = Mock()
            server.farmsteps_service.dispatch.return_value = {'ready': True}
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                url = f'http://127.0.0.1:{server.server_port}/api/farmsteps/'
                with urlopen(url + 'capabilities') as response:
                    self.assertTrue(json.load(response)['ready'])
                server.farmsteps_service.dispatch.reset_mock()
                for headers in [{'Origin': 'https://foreign.example'}, {'Host': 'foreign.example'}]:
                    req = Request(url + 'launch', b'{}', {'Content-Type': 'application/json', **headers}, method='POST')
                    with self.assertRaises(HTTPError) as caught:
                        urlopen(req)
                    self.assertEqual(caught.exception.code, 403)
                server.farmsteps_service.dispatch.assert_not_called()
            finally:
                server.shutdown()
                server.server_close()
                thread.join()


if __name__ == '__main__':
    unittest.main()
