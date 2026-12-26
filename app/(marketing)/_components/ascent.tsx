/**
 * The hero figure: one mountain, two ways up. The long route appears stretch by stretch,
 * the guided one all at once. Opacity only; with reduced motion both are simply there.
 */
const wander = [
  'M70 452 C120 440 150 470 196 446', 'S 250 396 206 384', 'S 120 398 116 358', 'S 190 316 246 336',
  'S 330 356 338 312', 'S 262 280 240 256', 'S 268 214 322 228', 'S 398 222 396 178', 'S 380 138 414 104',
];
/** Each stretch is drawn on its own, so give every segment its true start point. */
const starts = ['', 'M196 446 C230 428', 'M206 384 C162 372', 'M116 358 C112 318', 'M246 336 C302 356', 'M338 312 C346 268', 'M240 256 C218 232', 'M322 228 C376 242', 'M396 178 C394 134'];
const stretch = (i: number) => (i === 0 ? wander[0] : `${starts[i]} ${wander[i].replace('S ', '')}`);

export default function Ascent() {
  return (
    <figure className="m-ascent">
      <svg viewBox="0 0 640 500" role="img" aria-labelledby="ascent-title">
        <title id="ascent-title">A mountain with two routes from Base Camp to the Peak: a long winding one that took a year alone, and a direct one that took 24 hours once the way was known.</title>
        <path className="ridge-back" d="M0 372 L88 300 L140 326 L236 214 L292 250 L372 160 L470 236 L540 196 L640 292 L640 500 L0 500 Z" />
        <path className="ridge" d="M0 470 L74 432 L128 392 L176 398 L252 298 L296 306 L364 196 L388 184 L430 84 L462 142 L486 154 L524 232 L560 250 L600 322 L640 356 L640 500 L0 500 Z" />
        <path className="ridge-shade" d="M430 84 L462 142 L486 154 L524 232 L560 250 L600 322 L640 356 L640 500 L470 500 L492 402 L446 330 L464 246 L428 186 Z" />
        {wander.map((_, i) => <path key={i} className="route-long" style={{ animationDelay: `${0.25 + i * 0.22}s` }} d={stretch(i)} />)}
        <path className="route-short" d="M70 452 C210 440 420 330 430 92" />
        <circle className="camp" cx="70" cy="452" r="6" /><circle className="camp" cx="292" cy="351" r="6" /><circle className="camp camp-peak" cx="430" cy="86" r="8" />
        <text x="62" y="484">Base Camp</text><text x="306" y="378">The Climb</text><text x="446" y="78">The Peak</text>
        <text className="label-long" x="48" y="282">Alone: one year</text><text className="label-short" x="446" y="296">Knowing the way:</text><text className="label-short" x="446" y="320">24 hours</text>
      </svg>
      <figcaption>The same step, taken twice by our founder: getting a site approved in Google Search Console. <a href="#story">Read the story</a></figcaption>
    </figure>
  );
}
