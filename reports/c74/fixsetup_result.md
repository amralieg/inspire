C74-INSTSETUP-DECIDED FIXED code tip c9f1706a9b00d92ded6573790f16ecccce6a18b8: run() in app/installer/inspire_setup.py returns None again (decided inspireSetup test passes, 25/25 with noCompanyNames; failed before); the only caller inspire_installer.py install_redacted raises the C66 RuntimeError when run() returns None, so the job still fails; C66 test_redact 10/10 plus a new assertion that run() returns None (fails before). Closing grep: one call site of run().
SUBMIT-CI c9f1706a9b00d92ded6573790f16ecccce6a18b8
DONE c9f1706a9b00d92ded6573790f16ecccce6a18b8
