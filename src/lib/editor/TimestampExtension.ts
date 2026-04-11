import { Node, mergeAttributes } from '@tiptap/core';
import { formatTime } from '../utils/time';

export interface TimestampOptions {
  onTimestampClick?: (time: number) => void;
  HTMLAttributes: Record<string, unknown>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    timestamp: {
      insertTimestamp: (time: number) => ReturnType;
    };
  }
}

export const TimestampExtension = Node.create<TimestampOptions>({
  name: 'timestamp',

  group: 'inline',
  inline: true,
  selectable: true,
  atom: true,

  addOptions() {
    return {
      onTimestampClick: undefined,
      HTMLAttributes: {}
    };
  },

  addAttributes() {
    return {
      time: {
        default: 0,
        parseHTML: (element) => parseFloat(element.getAttribute('data-time') ?? '0'),
        renderHTML: (attributes) => ({
          'data-time': attributes.time
        })
      }
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[class="timestamp"]'
      }
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: 'timestamp',
        'data-time': node.attrs.time
      }),
      formatTime(node.attrs.time)
    ];
  },

  addCommands() {
    return {
      insertTimestamp:
        (time: number) =>
        ({ chain }) => {
          return chain()
            .insertContent({
              type: this.name,
              attrs: { time }
            })
            .run();
        }
    };
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      const span = document.createElement('span');
      span.className = 'timestamp';
      span.setAttribute('data-time', String(node.attrs.time));
      span.setAttribute('contenteditable', 'false');
      span.textContent = formatTime(node.attrs.time);

      span.addEventListener('click', () => {
        const time = node.attrs.time as number;
        if (this.options.onTimestampClick) {
          this.options.onTimestampClick(time);
        }
      });

      return {
        dom: span,
        update(updatedNode) {
          if (updatedNode.type !== node.type) return false;
          span.setAttribute('data-time', String(updatedNode.attrs.time));
          span.textContent = formatTime(updatedNode.attrs.time);
          return true;
        }
      };
    };
  }
});
