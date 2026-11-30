// page-flip(StPageFlip)의 ES 모듈 빌드에는 타입 선언이 없어 사용하는 부분만 선언합니다.
declare module 'page-flip/dist/js/page-flip.module.js' {
  export class PageFlip {
    constructor(element: HTMLElement, settings: Record<string, unknown>);
    loadFromHTML(items: HTMLElement[] | NodeListOf<HTMLElement>): void;
    on(event: 'flip' | 'changeState' | 'init' | 'update' | 'changeOrientation', cb: (e: any) => void): this;
    flip(page: number, corner?: 'top' | 'bottom'): void;
    flipNext(corner?: 'top' | 'bottom'): void;
    flipPrev(corner?: 'top' | 'bottom'): void;
    turnToPage(page: number): void;
    getCurrentPageIndex(): number;
    getState(): string;
    getSettings(): Record<string, any>;
    update(): void;
    destroy(): void;
  }
}
