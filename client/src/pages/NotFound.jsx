import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
export default function NotFound() {
  return (<div className="py-16 text-center"><Seo title="Page not found" description="This page does not exist." />
    <h1 className="font-display text-5xl">Page not found</h1>
    <Link to="/shop" className="mt-6 inline-block underline">Go to the shop</Link></div>);
}
