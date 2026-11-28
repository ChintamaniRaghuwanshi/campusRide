import { ArrowRight, BadgeCheck, BellRing, CarFront, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
export default function Landing(){
 return <main className="landing">
  <nav className="landing-nav"><div className="brand"><span className="brand-mark"><CarFront/></span><span>Campus<span>Ride</span></span></div><Link className="outline-btn" to="/auth">Sign in</Link></nav>
  <section className="hero">
   <div className="hero-copy"><span className="eyebrow">🚀 Made for college commutes</span><h1>Share the ride.<br/><em>Split the cost.</em></h1><p>Find verified classmates headed the same way. Safe, simple, and seriously more fun.</p><Link className="primary-btn hero-btn" to="/auth">Get Started with College Email <ArrowRight/></Link><div className="trust-row"><ShieldCheck/> College-verified <span>•</span> <Users/> Student-only</div></div>
   <div className="hero-art" aria-label="Ride matching illustration"><div className="orb orb-one"/><div className="orb orb-two"/><div className="route-card card-a"><div className="avatar">R</div><div><b>Rahul · 2nd Yr CSE</b><span>Campus → HSR Layout</span></div><BadgeCheck className="verified"/></div><div className="route-card card-b"><span className="mode-emoji">🛺</span><div><b>Leaving at 5:15 PM</b><span>2 seats left</span></div></div><div className="match-ring">MATCH!</div></div>
  </section>
  <section className="stats-strip"><div><strong>100%</strong><span>College verified</span></div><div><strong>10 min</strong><span>To find a ride</span></div><div><strong>₹₹₹</strong><span>Cost shared</span></div></section>
  <section className="how"><span className="eyebrow">How it works</span><h2>One ride, four easy steps</h2><div className="step-grid">
   {[['1','Verify','Use your college email'],['2','Post or Match','Choose direction and hub'],['3','Request','Get creator approval'],['4','Ride','Coordinate on WhatsApp']].map(s=><article key={s[0]}><b>{s[0]}</b><h3>{s[1]}</h3><p>{s[2]}</p></article>)}
  </div></section>
  <footer className="landing-footer"><BellRing/><span>Campus Ride — built for safer student commutes</span></footer>
 </main>;
}
