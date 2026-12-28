// REQ-792 live walk runner: runs spec792 of walkWizardFirst.mjs on the installed App.
import { main } from './rowwalk.mjs';
import { spec792 } from './walkWizardFirst.mjs';
main(spec792, import.meta.url);
