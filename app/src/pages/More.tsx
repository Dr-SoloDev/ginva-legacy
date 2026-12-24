import { Link } from "react-router-dom";
export default function More() {
  const items = ["/pawn-shop","/keeper","/ai-agent","/history","/settings","/risk"];
  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">
      <h1 className="text-2xl font-semibold text-text mb-4">More</h1>
      <ul className="space-y-2">
        {items.map((p) => (
          <li key={p}><Link to={p} className="text-primary hover:underline">{p}</Link></li>
        ))}
      </ul>
    </div>
  );
}
