// REQ-001 (c139g16): the Measure step (the walk found six decisions on one page) shows only the decision Next has reached; later ones are
// not rendered. The default-path walker does not open the Measure decisions, so this row-named entry runs the Measure walk that does
// (wizardMeasureParts: parts on screen per step, one current, must-exclude the others) beside the all-screens walks.
import './wizardMeasureParts.ui.test.mjs';
import './wizardOneScreenDecision.ui.test.mjs';
