import configparser
import datetime
import json
import os
import time
import urllib.error
import urllib.request

STATE = "/tmp/inspire_implement/net_state.json"
LOG = "/tmp/inspire_implement/net_log.txt"
EVERY = 20


def targets():
    c = configparser.ConfigParser()
    c.read(os.path.expanduser("~/.databrickscfg"))
    host = c["my-uae"]["host"].rstrip("/")
    return {"workspace": host + "/api/2.0/clusters/spark-versions", "github": "https://api.github.com/zen"}


def reachable(url):
    try:
        urllib.request.urlopen(urllib.request.Request(url, method="GET"), timeout=10)
        return True
    except urllib.error.HTTPError:
        return True
    except Exception:
        return False


def now():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def write_state(state):
    tmp = STATE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(state, f)
    os.replace(tmp, STATE)


def main():
    urls = targets()
    state = {name: {"up": None, "since": now()} for name in urls}
    while True:
        for name, url in urls.items():
            up = reachable(url)
            if up != state[name]["up"]:
                stamp = now()
                if state[name]["up"] is not None:
                    with open(LOG, "a") as f:
                        f.write(f"{stamp} {name} {'UP' if up else 'DOWN'} (was {'up' if state[name]['up'] else 'down'} since {state[name]['since']})\n")
                state[name] = {"up": up, "since": stamp}
        state["checked"] = now()
        write_state(state)
        time.sleep(EVERY)


if __name__ == "__main__":
    main()
