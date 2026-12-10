import { useRef, type ReactNode } from 'react';

/**
 * Área com rolagem lateral sem barra: clicar com o botão esquerdo e arrastar
 * move o conteúdo. Um arraste não conta como clique (não abre a linha).
 * A roda do mouse com Shift e o toque no celular continuam funcionando.
 */
export function ArrastarRolagem({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const arraste = useRef<{ x: number; y: number; left: number; top: number; moveu: boolean } | null>(null);

  return (
    <div
      ref={ref}
      className={`arrastar-rolagem cursor-grab overflow-auto active:cursor-grabbing ${className}`}
      onMouseDown={(e) => {
        if (e.button !== 0 || (e.target as HTMLElement).closest('input,select,textarea,button,a')) return;
        const el = ref.current!;
        arraste.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moveu: false };
        const mover = (ev: MouseEvent) => {
          const a = arraste.current; if (!a) return;
          const dx = ev.clientX - a.x, dy = ev.clientY - a.y;
          if (!a.moveu && Math.abs(dx) + Math.abs(dy) < 5) return;
          a.moveu = true;
          el.scrollLeft = a.left - dx;
          el.scrollTop = a.top - dy;
          ev.preventDefault();
        };
        const soltar = () => {
          window.removeEventListener('mousemove', mover);
          window.removeEventListener('mouseup', soltar);
          // deixa o clique que vem logo depois saber que foi arraste
          setTimeout(() => { arraste.current = null; }, 0);
        };
        window.addEventListener('mousemove', mover);
        window.addEventListener('mouseup', soltar);
      }}
      onClickCapture={(e) => { if (arraste.current?.moveu) { e.stopPropagation(); e.preventDefault(); } }}
      style={{ scrollbarWidth: 'none' }}
    >
      {children}
    </div>
  );
}
