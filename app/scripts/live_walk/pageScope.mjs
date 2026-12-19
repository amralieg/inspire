// REQ-1146: console and page errors count against a walk row only while the page is on the App's own host. The --dash and --genie steps open workspace UI pages (another host) whose assets the headless serverless browser cannot always load (CORS on the workspace asset host); those errors are the workspace's, not the generated App's, and are kept apart in log.foreignErrors.
export function isForeignPage(pageUrl, appHost) {
  let host = ''; try { host = new URL(pageUrl).host; } catch { /* about:blank and the like have no host */ }
  return host !== '' && host !== appHost;
}
