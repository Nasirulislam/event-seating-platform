import 'react';

declare global {
  namespace JSX {
    interface IntrinsicElements {
      circle: React.SVGProps<SVGCircleElement>;
    }
  }
}

export {};
