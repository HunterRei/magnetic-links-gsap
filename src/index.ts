import { gsap } from 'gsap';

export interface MagneticOptions {
  /** How far the element itself is pulled toward the cursor, 0–1. Default 0.4 */
  strength?: number;
  /** How far the inner content (text/icon) is pulled — usually more than `strength` for a parallax feel, 0–1. Default 0.65 */
  innerStrength?: number;
  /**
   * Activation radius in pixels, measured from the wrapper's center.
   * If omitted, the effect only activates while the cursor is directly over the element's original box.
   */
  radius?: number;
  /** Duration (seconds) of the follow tween. Default 0.5 */
  duration?: number;
  /** Ease used while following the cursor. Default 'power3.out' */
  ease?: string;
  /** Duration (seconds) of the "snap back" tween on mouse leave. Default 0.9 */
  releaseDuration?: number;
  /** Ease used when releasing back to origin — an elastic/back ease gives the best "magnetic" feel. Default 'elastic.out(1, 0.4)' */
  releaseEase?: string;
  /** Adds a subtle scale-up on hover. Default 1 (no scale) */
  hoverScale?: number;
  /** Adds a subtle rotation based on horizontal pull, in degrees. Default 0 (no tilt) */
  tilt?: number;
  /**
   * Selector (relative to each element) for the inner node that should move more than the container.
   * If not found, the element's contents are auto-wrapped in a span.
   */
  innerSelector?: string;
}

export interface MagneticInstance {
  /** Removes all listeners and tweens, and restores the DOM to its original state. */
  destroy: () => void;
  /** The elements this instance is controlling. */
  elements: HTMLElement[];
}

const DEFAULTS: Required<
  Omit<MagneticOptions, 'radius' | 'innerSelector'>
> = {
  strength: 0.4,
  innerStrength: 0.65,
  duration: 0.5,
  ease: 'power3.out',
  releaseDuration: 0.9,
  releaseEase: 'elastic.out(1, 0.4)',
  hoverScale: 1,
  tilt: 0,
};

function setUpInner(el: HTMLElement, innerSelector?: string): { node: HTMLElement; autoWrapped: boolean } {
  if (innerSelector) {
    const found = el.querySelector<HTMLElement>(innerSelector);
    if (found) return { node: found, autoWrapped: false };
  }

  const existing = el.querySelector<HTMLElement>(':scope > .magnetic-inner');
  if (existing) return { node: existing, autoWrapped: false };

  // Auto-wrap existing contents so we have a layer to move independently.
  const wrapper = document.createElement('span');
  wrapper.className = 'magnetic-inner';
  wrapper.style.display = 'inline-block';
  wrapper.style.willChange = 'transform';
  while (el.firstChild) wrapper.appendChild(el.firstChild);
  el.appendChild(wrapper);
  return { node: wrapper, autoWrapped: true };
}

/**
 * Wraps `el` in a static, non-transformed container. This container is what owns the
 * hover/mousemove listeners and the geometry used to compute pull distance — because it
 * never moves, its hitbox can't drift away from the cursor the way `el`'s does once it's
 * being translated. Without this, fast cursor movement (especially in Firefox) can carry
 * the mouse off the element's live, shifted hitbox with no further mousemove/mouseleave
 * ever firing, leaving the element stuck mid-pull.
 */
function setUpHitArea(el: HTMLElement): HTMLElement {
  const parent = el.parentNode;
  if (!parent) return el; // detached element, nothing we can do

  const wrapper = document.createElement('span');
  wrapper.className = 'magnetic-hit-area';
  wrapper.style.display = 'inline-block';
  parent.insertBefore(wrapper, el);
  wrapper.appendChild(el);
  return wrapper;
}

function bindOne(el: HTMLElement, opts: Required<Omit<MagneticOptions, 'radius' | 'innerSelector'>> & {
  radius?: number;
}): () => void {
  const { node: inner, autoWrapped } = setUpInner(el, (opts as MagneticOptions).innerSelector);
  const hitArea = setUpHitArea(el);

  el.style.willChange = 'transform';
  (el.style as any).display = el.style.display || 'inline-block';

  let hovering = false;

  // NOTE: every property update below goes through plain gsap.to() + overwrite: true,
  // rather than gsap.quickTo(). quickTo is faster, but its persistent internal tween
  // breaks permanently if anything else (like a release tween) touches the same
  // target/property while it's still mid-flight — which is the normal case here, not
  // an edge case. Plain tweens with overwrite: true handle being interrupted and
  // re-triggered from any state reliably, which matters more than the perf gain.

  function handleMove(e: MouseEvent) {
    const rect = hitArea.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;

    if (opts.radius) {
      const dist = Math.hypot(dx, dy);
      if (dist > opts.radius) {
        if (hovering) release();
        return;
      }
      if (!hovering) engage();
    }

    const rotate = opts.tilt ? gsap.utils.clamp(-opts.tilt, opts.tilt, dx * 0.05) : undefined;

    gsap.to(el, {
      x: dx * opts.strength,
      y: dy * opts.strength,
      ...(rotate !== undefined ? { rotate } : {}),
      duration: opts.duration,
      ease: opts.ease,
      overwrite: true,
    });
    gsap.to(inner, {
      x: dx * opts.innerStrength,
      y: dy * opts.innerStrength,
      duration: opts.duration,
      ease: opts.ease,
      overwrite: true,
    });
  }

  function engage() {
    hovering = true;
    if (opts.hoverScale !== 1) {
      gsap.to(el, { scale: opts.hoverScale, duration: 0.3, ease: 'power2.out', overwrite: true });
    }
  }

  function release() {
    hovering = false;
    gsap.to([el, inner], {
      x: 0,
      y: 0,
      rotate: 0,
      scale: 1,
      duration: opts.releaseDuration,
      ease: opts.releaseEase,
      overwrite: true,
    });
  }

  const moveTarget: HTMLElement | Document = opts.radius ? document : hitArea;
  moveTarget.addEventListener('mousemove', handleMove as EventListener);

  if (!opts.radius) {
    hitArea.addEventListener('mouseenter', engage);
    hitArea.addEventListener('mouseleave', release);
  }

  return () => {
    moveTarget.removeEventListener('mousemove', handleMove as EventListener);
    if (!opts.radius) {
      hitArea.removeEventListener('mouseenter', engage);
      hitArea.removeEventListener('mouseleave', release);
    }
    gsap.killTweensOf(el);
    gsap.killTweensOf(inner);
    gsap.set([el, inner], { clearProps: 'transform' });

    // Undo the auto-wrapped inner span, if we created one.
    if (autoWrapped && inner.parentNode === el) {
      while (inner.firstChild) el.insertBefore(inner.firstChild, inner);
      el.removeChild(inner);
    }

    // Restore original DOM structure: unwrap el from hitArea.
    const parent = hitArea.parentNode;
    if (parent) {
      parent.insertBefore(el, hitArea);
      parent.removeChild(hitArea);
    }
  };
}

/**
 * Applies a magnetic hover-pull effect to one or more elements.
 *
 * @param target CSS selector string, a single element, or a NodeList/array of elements.
 * @param options Configuration for strength, easing, radius, etc.
 */
export function createMagneticLinks(
  target: string | HTMLElement | NodeListOf<HTMLElement> | HTMLElement[],
  options: MagneticOptions = {}
): MagneticInstance {
  const elements: HTMLElement[] =
    typeof target === 'string'
      ? Array.from(document.querySelectorAll<HTMLElement>(target))
      : target instanceof HTMLElement
      ? [target]
      : Array.from(target);

  const merged = { ...DEFAULTS, ...options };
  const cleanups = elements.map((el) => bindOne(el, merged));

  return {
    elements,
    destroy: () => cleanups.forEach((fn) => fn()),
  };
}

export default createMagneticLinks;
