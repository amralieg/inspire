// REQ-1257 (High): the strategy/catalog PDF layout of a 600 use case run is faster (REQ-806 redesign, about 20%) with byte-identical output.
// Row-named proof: the real browser runner cases of w86Pdf600.ui.test.mjs: build under 20 s, must-keep layout equality with the layout
// before the redesign, must-fail: the layout takes at most 85% of the old time.
import './w86Pdf600.ui.test.mjs';
