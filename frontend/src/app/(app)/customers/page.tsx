import Link from "next/link";
import { getSessionUser } from "@/lib/session";
import { serverApi } from "@/lib/api";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Table, Thead, Tbody, Tr, Th, Td } from "@/components/ui/table";
import { LifecycleBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Search, Download, Users } from "lucide-react";
import { formatINR, formatNum, relativeTime } from "@/lib/utils";
import { AddCustomerButton } from "./add-customer-button";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; lifecycle?: string; page?: string }> }) {
  const user = await getSessionUser();
  const sp = await searchParams;
  const q = sp.q?.trim();
  const lifecycle = sp.lifecycle;
  const page = Math.max(1, parseInt(sp.page ?? "1"));
  const take = 25;
  const skip = (page - 1) * take;

  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (lifecycle) query.set("lifecycle", lifecycle);
  query.set("page", String(page));
  query.set("take", String(take));

  const data = await serverApi<{ customers: any[]; total: number; pages: number }>(`/customers?${query.toString()}`);
  const customers = data.customers;
  const total = data.total;
  const pages = data.pages;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description={`${formatNum(total)} unified profiles across your brands`}
        actions={
          <>
            <Button variant="outline" size="sm"><Download size={14} /> Export</Button>
            <AddCustomerButton brands={user.brands} />
          </>
        }
      />

      <form className="flex flex-wrap items-center gap-2" action="">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search" name="q" defaultValue={q}
            placeholder="Search by name, email, phone, ID…"
            className="h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          />
        </div>
        <select name="lifecycle" defaultValue={lifecycle ?? ""} className="h-9 rounded-lg border border-border bg-surface px-3 text-sm">
          <option value="">All lifecycles</option>
          {["NEW", "ACTIVE", "VIP", "AT_RISK", "CHURNED"].map((l) => <option key={l}>{l}</option>)}
        </select>
        <Button type="submit" variant="outline" size="sm">Filter</Button>
      </form>

      {customers.length === 0 ? (
        <Empty icon={<Users />} title="No customers found" description="Adjust your filters or add a new customer." />
      ) : (
        <Card>
          <Table>
            <Thead>
              <Tr>
                <Th>Customer</Th>
                <Th>Brand</Th>
                <Th>Lifecycle</Th>
                <Th>City</Th>
                <Th className="text-right">Orders</Th>
                <Th className="text-right">CLTV</Th>
                <Th>Last order</Th>
              </Tr>
            </Thead>
            <Tbody>
              {customers.map((c) => (
                <Tr key={c.id}>
                  <Td>
                    <Link href={`/customers/${c.id}`} className="flex items-center gap-3 hover:text-brand-700">
                      <Avatar name={c.name} size={32} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{c.name}</p>
                        <p className="text-xs text-muted truncate">{c.email}</p>
                      </div>
                    </Link>
                  </Td>
                  <Td>
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: `${c.brand.color}1a`, color: c.brand.color }}>{c.brand.name}</span>
                  </Td>
                  <Td><LifecycleBadge value={c.lifecycle} /></Td>
                  <Td className="text-sm">{c.city ?? "—"}</Td>
                  <Td className="text-right tabular-nums">{c.totalOrders}</Td>
                  <Td className="text-right font-medium tabular-nums">{formatINR(c.cltv)}</Td>
                  <Td className="text-xs text-muted">{relativeTime(c.lastOrderAt)}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs">
            <p className="text-muted">Showing {skip + 1}–{Math.min(skip + take, total)} of {formatNum(total)}</p>
            <div className="flex items-center gap-2">
              {page > 1 ? (
                <Link
                  href={{ query: { ...sp, page: page - 1 } }}
                  className="rounded-md border border-border px-2 py-1 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                >Prev</Link>
              ) : (
                <span aria-disabled="true" className="rounded-md border border-border px-2 py-1 text-muted opacity-50 cursor-not-allowed">Prev</span>
              )}
              <span>Page {page} of {pages}</span>
              {page < pages ? (
                <Link
                  href={{ query: { ...sp, page: page + 1 } }}
                  className="rounded-md border border-border px-2 py-1 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
                >Next</Link>
              ) : (
                <span aria-disabled="true" className="rounded-md border border-border px-2 py-1 text-muted opacity-50 cursor-not-allowed">Next</span>
              )}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
