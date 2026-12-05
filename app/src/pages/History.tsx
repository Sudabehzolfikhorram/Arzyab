import { Activity, ArrowRight, SearchNormal1 } from "iconsax-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ActivityList, useActivity, type ActivityKind } from "@/components/activity";
import { Icon } from "@/components/ui/icon";
import { Select } from "@/components/ui/overlays";
import { Button, Card, EmptyState, Input, PageHeader } from "@/components/ui/primitives";
import { visibleCandidates } from "@/data/logic";
import { faNum } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";

const PAGE = 30;

export function HistoryPage() {
  const { data } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const all = useActivity(visibleCandidates(data, me));
  const [kind, setKind] = useState<"all" | ActivityKind | "decision">("all");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const query = q.trim();
  const list = all.filter(
    (a) => (kind === "all" || a.kind === kind || (kind === "decision" && (a.kind === "accepted" || a.kind === "rejected"))) && (!query || a.target.includes(query) || a.who.includes(query)),
  );
  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت به داشبورد" onClick={() => navigate("/")}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title="تاریخچه"
        description={`${faNum(all.length)} رویداد ثبت‌شده در متقاضیانی که می‌بینید.`}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-72">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی نام متقاضی یا ارزیاب" aria-label="جستجو" start={<Icon icon={SearchNormal1} size={18} />} />
        </div>
        <Select
          aria-label="نوع رویداد"
          className="w-full sm:w-48"
          value={kind}
          onValueChange={(v) => {
            setKind(v as typeof kind);
            setShown(PAGE);
          }}
          options={[
            { value: "all", label: "همه رویدادها" },
            { value: "submit", label: "ثبت نتیجه مصاحبه" },
            { value: "decision", label: "تصمیم نهایی" },
            { value: "created", label: "ثبت متقاضی" },
          ]}
        />
      </div>
      <Card className="pt-5">
        {list.length ? <ActivityList items={list.slice(0, shown)} /> : <EmptyState icon={<Icon icon={Activity} size={26} variant="Bulk" />} title="رویدادی پیدا نشد" />}
        {list.length > shown && (
          <div className="border-t border-border p-3 text-center">
            <Button variant="ghost" onClick={() => setShown((n) => n + PAGE)}>
              {faNum(Math.min(PAGE, list.length - shown))} رویداد قدیمی‌تر
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
