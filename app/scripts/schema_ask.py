def schema_ask_verdict(fix_creates_schema):
    return "WITHDRAW" if fix_creates_schema else "KEEP"
