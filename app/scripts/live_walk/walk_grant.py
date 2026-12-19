# REQ-189 L07: the walk SP must be a manager of the scratch App it walks (uninstall is a managers-only route).
from databricks.sdk.service.apps import AppAccessControlRequest, AppPermissionLevel


def grant_app_manage(w, app_url, sp_application_id):
    """Grant the walk SP CAN_MANAGE on the App whose URL is app_url (found by URL). Returns the app name, or None if not found."""
    want = app_url.rstrip("/")
    for a in w.apps.list():
        if (a.url or "").rstrip("/") == want:
            w.apps.update_permissions(app_name=a.name, access_control_list=[AppAccessControlRequest(
                service_principal_name=sp_application_id, permission_level=AppPermissionLevel.CAN_MANAGE)])
            return a.name
    return None
