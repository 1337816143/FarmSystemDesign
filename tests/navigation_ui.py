"""Navigate with the visible workspaces directory, including on phones."""
def navigate_workspace(page, route):
    drawer = page.locator('#fdx-directory')
    if drawer.count() and not drawer.is_visible():
        page.locator('[data-action="menu"]').click()
    page.locator(f'nav [data-nav="{route}"]').click()
