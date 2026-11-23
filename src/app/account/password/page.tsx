import { requireUserPage } from "@/lib/auth";
import PasswordForm from "@/components/account/password-form";
import { Card } from "@/components/account/ui";
import { PageTitle } from "@/components/admin/ui";

export default async function AccountPasswordPage() {
  const user = await requireUserPage();
  // 畫面上只顯示部分 Email，例如 c***@gmail.com
  const [local, domain] = user.email.split("@");
  const maskedEmail = `${local.slice(0, 1)}***@${domain}`;

  return (
    <>
      <PageTitle title="修改密碼" desc="需要先確認身分，並輸入寄到會員信箱的驗證碼。忘記目前的密碼也可以改用 Email 驗證。" />
      <div className="max-w-xl">
        <Card>
          <PasswordForm maskedEmail={maskedEmail} />
        </Card>
      </div>
    </>
  );
}
