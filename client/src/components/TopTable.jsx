import { Link } from 'react-router';
import { RecurredBadge, ServiceTile, StatusBadge } from './Badges.jsx';

function TopRow({ item }) {
  const { _id, title, service, occurrenceCount, status, recurred } = item;
  return (
    <tr>
      <th scope="row" className="px-5 py-2.5 font-medium max-sm:px-3">
        <Link
          to={`/incidents/${_id}`}
          className="flex items-center gap-2.5 wrap-anywhere hover:underline"
        >
          <ServiceTile name={service} />
          {title}
        </Link>
      </th>
      <td className="px-3 text-right max-sm:px-1 font-semibold">
        {occurrenceCount}
      </td>
      <td className="px-5 max-sm:px-3">
        {recurred ? <RecurredBadge /> : <StatusBadge value={status} />}
      </td>
    </tr>
  );
}

export default function TopTable({ items }) {
  return (
    <section className="card min-w-0 pt-4.5 pb-1.5">
      <div className="flex items-center justify-between px-5 pb-1.5">
        <h2 className="text-base">Top recurring</h2>
        <Link
          to="/incidents"
          className="text-[0.8125rem] font-medium text-green-700"
        >
          View all
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-soft border-line border-b text-xs">
            <tr>
              <th scope="col" className="px-5 py-2.5 font-medium max-sm:px-3">
                Incident
              </th>
              <th
                scope="col"
                className="px-3 py-2.5 text-right max-sm:px-1 font-medium"
              >
                Seen
              </th>
              <th scope="col" className="px-5 py-2.5 font-medium max-sm:px-3">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-hair divide-y">
            {items.map((item) => (
              <TopRow key={item._id} item={item} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
