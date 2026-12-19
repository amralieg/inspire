// REQ-788 one-row walk: the first Start New Discovery page asks the business first (walkWizardFirst.mjs holds the spec).
import { main } from './rowwalk.mjs';
import { spec788 } from './walkWizardFirst.mjs';
main(spec788, import.meta.url);
