// REQ-787 live walk runner: runs spec787 of walkWizardFirst.mjs on the installed App.
import { main } from './rowwalk.mjs';
import { spec787 } from './walkWizardFirst.mjs';
main(spec787, import.meta.url);
