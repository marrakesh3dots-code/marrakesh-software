import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Pages are loaded on demand, so the first visit can take a moment.
configure({ asyncUtilTimeout: 8000 });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
window.matchMedia = ((q: string) => ({ matches: q.includes('min-width'), media: q, addEventListener() {}, removeEventListener() {} })) as any;
window.scrollTo = (() => {}) as any;
Element.prototype.scrollIntoView = () => {};
(globalThis as any).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
Element.prototype.hasPointerCapture = () => false;
document.elementFromPoint = () => null;
