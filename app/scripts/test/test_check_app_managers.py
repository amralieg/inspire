import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from check_app_managers import unauthorized_managers


def entry(who, level, inherited=False, key="user_name"):
    return {key: who, "all_permissions": [{"permission_level": level, "inherited": inherited}]}


class AppManagers(unittest.TestCase):
    # REQ-556 (SEC-37313): only the owner and inherited admin grants may manage the App.
    def test_flags_a_service_principal_with_can_manage(self):
        acl = {"access_control_list": [entry("sp-1", "CAN_MANAGE", key="service_principal_name"), entry("me", "IS_OWNER")]}
        self.assertEqual(unauthorized_managers(acl, "me"), ["sp-1"])

    def test_owner_admins_and_users_pass(self):
        acl = {"access_control_list": [entry("me", "CAN_MANAGE"), entry("admins", "CAN_MANAGE", True, "group_name"), entry("users", "CAN_USE", key="group_name")]}
        self.assertEqual(unauthorized_managers(acl, "me"), [])


if __name__ == "__main__":
    unittest.main()
