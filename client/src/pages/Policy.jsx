import { useParams, Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { POLICIES } from '../config/policies';

export default function Policy() {
  const policy = POLICIES[useParams().slug];
  if (!policy) return <div className="py-16 text-center"><h1 className="font-display text-5xl">Page not found</h1><Link to="/" className="mt-4 inline-block underline">Home</Link></div>;
  return (
    <article className="mx-auto max-w-3xl">
      <Seo title={`${policy.title} | AVR Group`} description={policy.sections[0][1][0].slice(0, 155)} />
      <h1 className="font-display text-5xl">{policy.title}</h1>
      <div className="mt-8 space-y-8">
        {policy.sections.map(([heading, paras]) => (
          <section key={heading}>
            <h2 className="font-display text-3xl">{heading}</h2>
            {paras.map((p, i) => <p key={i} className="mt-2 leading-relaxed text-ink/75">{p}</p>)}
          </section>
        ))}
      </div>
    </article>
  );
}
