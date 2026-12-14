from pathlib import Path
import os
import subprocess
import threading


class FarmStepsService:
    def __init__(self, runtime=None):
        self.runtime = Path(runtime or Path(__file__).resolve().parents[2] / '.data-cache' / 'farmsteps-runtime').resolve()
        self.process = None
        self.lock = threading.Lock()

    def ready(self):
        return os.name == 'nt' and all((self.runtime / name).is_file() for name in (
            'Bin/FarmSTEPS.exe', 'Input/ROTAT.mdb', 'Input/LandDB.mdb', 'Input/DE.mdb'))

    def dispatch(self, action, body=None):
        if action == 'capabilities' and body is None:
            return {'ready': self.ready(), 'browserEngine': 'farmsteps-compatible-0.1.1', 'originalProjectMapping': False}
        if action != 'launch' or body != {}:
            raise ValueError('Unsupported FarmSTEPS request')
        if not self.ready():
            raise ValueError('Original FarmSTEPS runtime is not configured')
        with self.lock:
            if self.process is None or self.process.poll() is not None:
                self.process = subprocess.Popen([str(self.runtime / 'Bin' / 'FarmSTEPS.exe')], cwd=self.runtime / 'Bin')
            return {'started': True, 'pid': self.process.pid, 'projectMapping': False}
