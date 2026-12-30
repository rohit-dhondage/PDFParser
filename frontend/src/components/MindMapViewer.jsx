import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import './MindMapViewer.css';

function MindMapBranch({ node, depth = 0 }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;

  const rowClass =
    depth === 0
      ? 'ipdf-mm-row ipdf-mm-row--root'
      : depth === 1
        ? 'ipdf-mm-row ipdf-mm-row--branch'
        : 'ipdf-mm-row ipdf-mm-row--leaf';

  return (
    <div className="ipdf-mm-node">
      <div className={rowClass}>
        {hasChildren ? (
          <button
            type="button"
            className="ipdf-mm-toggle"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${node.label}`}
          >
            {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </button>
        ) : (
          <span className="ipdf-mm-dot" aria-hidden="true" />
        )}
        <span>{node.label}</span>
      </div>

      {hasChildren && expanded && (
        <div className="ipdf-mm-children" role="group">
          {node.children.map((child) => (
            <MindMapBranch key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function MindMapViewer({ root }) {
  if (!root) return null;

  return (
    <div className="ipdf-mindmap" role="tree" aria-label="Document mind map">
      <MindMapBranch node={root} depth={0} />
    </div>
  );
}

export default MindMapViewer;
