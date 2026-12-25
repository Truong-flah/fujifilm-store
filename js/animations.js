/* ==========================================================================
   FUJI ATELIER — GSAP 3.13 + ScrollTrigger Choreography
   Follows official gsap-scrolltrigger best practices:
   - Single gsap.registerPlugin(ScrollTrigger)
   - gsap.matchMedia() respecting prefers-reduced-motion: reduce
   - Top-to-bottom ScrollTrigger creation order
   - Never mixes scrub & toggleActions on the same ScrollTrigger
   - ease: 'none' on containerAnimation horizontal scroll
   - ScrollTrigger.batch() for grids & gsap.quickTo() for magnetic CTAs
   - Automatic visible fallback when GSAP CDN is unavailable offline
   ========================================================================== */

(function () {
  'use strict';

  function initAnimations() {
    if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      // Offline graceful fallback: keep everything crisp & visible
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Sticky header glass depth on scroll
    const header = document.getElementById('site-header');
    if (header) {
      ScrollTrigger.create({
        start: 36,
        onEnter: () => header.classList.add('is-scrolled'),
        onLeaveBack: () => header.classList.remove('is-scrolled')
      });
    }

    const mm = gsap.matchMedia();

    // Respect reduced-motion: skip kinetic choreography and leave final state visible
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // 1. Hero Entrance Timeline (immediate playback above the fold)
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      heroTl
        .from('.hero-img', {
          scale: 1.12,
          opacity: 0.72,
          duration: 1.35,
          ease: 'expo.out'
        }, 0)
        .from('.hero-stagger', {
          y: 26,
          opacity: 0,
          duration: 0.8,
          stagger: 0.08
        }, 0.12)
        .from('.scroll-cue', {
          opacity: 0,
          y: -8,
          duration: 0.6
        }, 0.75);

      // 2. Hero Scroll Parallax (background layer only — scrub, no toggleActions)
      gsap.to('.hero-img', {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6
        }
      });

      // 3. Scroll cue gentle bob (paused when offscreen via ScrollTrigger)
      const cueTween = gsap.to('.scroll-line', {
        scaleY: 0.65,
        transformOrigin: 'top center',
        opacity: 0.45,
        duration: 1.1,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true
      });
      ScrollTrigger.create({
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        onLeave: () => cueTween.pause(),
        onEnterBack: () => cueTween.resume()
      });

      // 4. Batched Section Reveals (top-to-bottom natural rhythm)
      ScrollTrigger.batch('.reveal-item', {
        interval: 0.08,
        batchMax: 6,
        start: 'top 88%',
        once: true,
        onEnter: (batch) => {
          gsap.fromTo(
            batch,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              stagger: 0.07,
              ease: 'power2.out',
              overwrite: true
            }
          );
        }
      });

      // 5. Desktop Horizontal Scroll Lens Showcase (pin + scrub + ease: 'none')
      const lensSection = document.getElementById('lens-showcase');
      const lensPin = lensSection ? lensSection.querySelector('.lens-showcase-pin') : null;
      const lensTrack = document.getElementById('lens-track');

      if (lensSection && lensPin && lensTrack && window.innerWidth >= 1024) {
        const getScrollAmount = () => Math.max(0, lensTrack.scrollWidth - window.innerWidth + 80);

        const scrollTween = gsap.to(lensTrack, {
          x: () => -getScrollAmount(),
          ease: 'none', // Mandatory for 1:1 scroll mapping
          scrollTrigger: {
            trigger: lensSection,
            pin: lensPin,
            start: 'top top+=60',
            end: () => '+=' + getScrollAmount(),
            scrub: 0.7,
            invalidateOnRefresh: true
          }
        });

        // Subtle counter-parallax on slide images inside containerAnimation
        gsap.utils.toArray('.lens-slide-media img').forEach((img) => {
          gsap.fromTo(
            img,
            { scale: 1.08, xPercent: -3 },
            {
              scale: 1,
              xPercent: 3,
              ease: 'none',
              scrollTrigger: {
                trigger: img.closest('.lens-slide'),
                containerAnimation: scrollTween,
                start: 'left right',
                end: 'right left',
                scrub: true
              }
            }
          );
        });
      }

      // 6. Animated Counter Stats in Journal section
      document.querySelectorAll('[data-counter]').forEach((el) => {
        const target = parseFloat(el.dataset.counter || '0');
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const suffix = el.dataset.suffix || '';
        const state = { val: 0 };

        ScrollTrigger.create({
          trigger: el,
          start: 'top 90%',
          once: true,
          onEnter: () => {
            gsap.to(state, {
              val: target,
              duration: 1.4,
              ease: 'power2.out',
              onUpdate: () => {
                if (decimals > 0) {
                  el.textContent = state.val.toFixed(decimals) + suffix;
                } else {
                  el.textContent = Math.round(state.val).toLocaleString('vi-VN') + suffix;
                }
              }
            });
          }
        });
      });

      // 7. Magnetic Pull on primary focal CTAs (using gsap.quickTo)
      const magneticButtons = document.querySelectorAll('.magnetic-btn');
      const cleanupFns = [];

      magneticButtons.forEach((btn) => {
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });

        const onMove = (e) => {
          const r = btn.getBoundingClientRect();
          xTo((e.clientX - r.left - r.width / 2) * 0.2);
          yTo((e.clientY - r.top - r.height / 2) * 0.2);
        };
        const onLeave = () => {
          xTo(0);
          yTo(0);
        };

        btn.addEventListener('pointermove', onMove);
        btn.addEventListener('pointerleave', onLeave);
        cleanupFns.push(() => {
          btn.removeEventListener('pointermove', onMove);
          btn.removeEventListener('pointerleave', onLeave);
        });
      });

      return () => {
        cleanupFns.forEach((fn) => fn());
        cueTween.kill();
      };
    });

    // Expose safe animation helpers to app.js
    window.FUJI_MOTION = {
      animateCards() {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) return;
        gsap.fromTo(
          '#product-grid .product-card',
          { opacity: 0, y: 18, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.42,
            stagger: { each: 0.04, from: 'start' },
            ease: 'power2.out',
            clearProps: 'transform',
            overwrite: true
          }
        );
      },
      pulseCart() {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) return;
        gsap.fromTo(
          '#cart-open-btn',
          { scale: 1 },
          { scale: 1.07, duration: 0.16, ease: 'power2.out', yoyo: true, repeat: 1 }
        );
      },
      refresh() {
        ScrollTrigger.refresh();
      }
    };

    // Refresh after fonts and images settle
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAnimations);
  } else {
    initAnimations();
  }
})();
