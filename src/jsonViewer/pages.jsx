import { useJsonViewerController } from './useJsonViewerController.js';
import JsonViewerSample from './designs/JsonViewerSample.jsx';
import { useDesignValidator } from '../fileUpload/validateDesign.js';
import { JSON_VIEWER_RULES } from './validateDesign.js';

export function JsonViewerPage(props) {
  var controller = useJsonViewerController(props);
  var ref = useDesignValidator('JsonViewerPage', JSON_VIEWER_RULES);
  return <div ref={ref}><JsonViewerSample {...controller} /></div>;
}
