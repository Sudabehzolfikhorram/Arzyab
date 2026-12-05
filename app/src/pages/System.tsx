import { ShieldCross, ArrowRight, TaskSquare, SearchStatus } from "iconsax-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/primitives";

export function NoAccess() {
  const [sent, setSent] = useState(false);
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-destructive-subtle text-destructive-text">
          <Icon icon={ShieldCross} size={30} variant="Bulk" />
        </div>
        <h1 className="text-[22px] font-bold">به این صفحه دسترسی ندارید</h1>
        <p className="mt-2 text-[14px] leading-7 text-muted-foreground">نقش‌های شما اجازه دیدن این بخش را نمی‌دهد. اگر برای کارتان لازم است، از مدیرعامل دسترسی بخواهید.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild variant="primary">
            <Link to="/inbox">
              <Icon icon={TaskSquare} size={18} />
              بازگشت به کارهای من
            </Link>
          </Button>
          <Button
            variant="outline"
            disabled={sent}
            onClick={() => {
              setSent(true);
              toast.success("درخواست دسترسی برای مدیرعامل فرستاده شد.");
            }}
          >
            {sent ? "درخواست فرستاده شد" : "درخواست دسترسی از مدیرعامل"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <Icon icon={SearchStatus} size={30} variant="Bulk" />
        </div>
        <h1 className="text-[22px] font-bold">این صفحه پیدا نشد</h1>
        <p className="mt-2 text-[14px] leading-7 text-muted-foreground">ممکن است پیوند اشتباه باشد یا مورد موردنظر حذف شده باشد.</p>
        <Button className="mt-6" variant="outline" onClick={() => navigate(-1)}>
          <Icon icon={ArrowRight} size={18} />
          بازگشت
        </Button>
      </div>
    </div>
  );
}

export function NotFoundInline({ what }: { what: string }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-center">
      <div>
        <p className="text-[18px] font-bold">{what} پیدا نشد</p>
        <p className="mt-1 text-[14px] text-muted-foreground">ممکن است حذف شده باشد یا پیوند اشتباه باشد.</p>
      </div>
    </div>
  );
}
