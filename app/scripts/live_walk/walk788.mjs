// REQ-788 live walk runner: runs spec788 of walkWizardFirst.mjs on the installed App.
import { main } from './rowwalk.mjs';
import { spec788 } from './walkWizardFirst.mjs';
main(spec788, import.meta.url);
