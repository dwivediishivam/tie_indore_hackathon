"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { buttonClass } from "../ui";
import { span, useScrollThrough } from "./useScroll";

const HANGING = [["saree", "Cotton saree", "₹2,450"], ["dupatta", "Jaal dupatta", "₹850"], ["stole", "Indigo stole", "₹550"], ["cushion", "Cushions", ""], ["bedsheet", "Bedsheet", ""]] as const;

/** The opening: a closed shop shutter that rolls up as the visitor scrolls. */
export function Shutter() {
  const [ref, p] = useScrollThrough<HTMLElement>();
  const lift = span(p, 0.03, 0.78);
  const raise = () => {
    const box = ref.current;
    if (box) scrollTo({ top: box.offsetTop + (box.offsetHeight - innerHeight) * 0.86, behavior: "smooth" });
  };
  return (
    <section ref={ref} className="shop-front" aria-label="Vyapar Setu: say it, and your shop is online">
      <div className="front-stage">
        {/* Inside the shop */}
        <div className="inside">
          <div className="inside-copy">
            <p className="hand hindi">आइए, दुकान खुली है</p>
            <h2>Talk about your craft.<br />Walk out with a shop.</h2>
            <p>Vyapar Setu turns a chat in Hindi, Hinglish or English into a shop website, studio product photos, posters and an order desk. You approve every change.</p>
            <div className="cta-row">
              <Link href="/app" className={buttonClass({ variant: "primary", size: "lg" })} tabIndex={lift > 0.6 ? 0 : -1}>Open your shop</Link>
              <a href="#bench" className={buttonClass({ size: "lg" })} tabIndex={lift > 0.6 ? 0 : -1}>Watch it happen</a>
            </div>
          </div>
          <div className="clothesline" aria-label="Pieces from the made-up demo shop Reva Chhaap">
            {HANGING.map(([key, name, price], i) => (
              <figure key={key} className="hung" style={{ animationDelay: `${i * -1.3}s` }}>
                <img src={`/demo/pro-${key}.jpg`} alt={`${name}, AI-styled sample`} />
                <figcaption>{name}{price && <b>{price}</b>}</figcaption>
              </figure>
            ))}
          </div>
          <p className="inside-note">Reva Chhaap is a made-up shop. Pictures are AI-made samples.</p>
        </div>

        {/* The shutter */}
        <div className="shutter" style={{ transform: `translate3d(0, ${-lift * 101}%, 0)` }} aria-hidden={lift > 0.95}>
          <div className="painted">
            <p className="painted-top">टीम स्पैमबॉट्स की पेशकश</p>
            <h1><span className="painted-name">Vyapar Setu</span><span className="painted-hindi">बोलिए, दुकान खुल गई</span><span className="painted-eng">Say it. Your shop is online.</span></h1>
            <p className="painted-foot">Digital Infrastructure · TiE Indore BUILD 2036</p>
          </div>
          <button type="button" className="pull" onClick={raise} tabIndex={lift > 0.9 ? -1 : 0}><span className="pull-bar" />Scroll or press to raise the shutter</button>
        </div>
        <div className="roller" aria-hidden />
      </div>
    </section>
  );
}
