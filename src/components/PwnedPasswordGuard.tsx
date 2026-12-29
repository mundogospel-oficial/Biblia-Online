import React, { useEffect, useState } from "react";
import { useAuth, forceSignOut } from "@/contexts/AuthContext";
import { checkStoredEncryptedPasswordLeak } from "@/utils/pwnedPasswordValidator";
import { MandatoryPwnedPasswordModal } from "./MandatoryPwnedPasswordModal";

/**
 * Monitor global que revalida o fragmento criptografado (AES-256-GCM + SHA-1 k-Anonymity)
 * da senha de sessões já autenticadas. Se um vazamento for detectado, exige troca imediata.
 */
export const PwnedPasswordGuard: React.FC = () => {
  const { user, loading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [pwnedCount, setPwnedCount] = useState(0);

  useEffect(() => {
    let active = true;

    const runCheck = async () => {
      if (loading || !user?.sub) {
        if (active) setIsOpen(false);
        return;
      }

      if (typeof window !== "undefined") {
        try {
          if (sessionStorage.getItem("auth_pending_verification") === "true") {
            return;
          }
        } catch {
          // ignora
        }
      }

      const result = await checkStoredEncryptedPasswordLeak(user.sub);
      if (!active) return;

      if (result.isPwned) {
        setPwnedCount(result.count);
        setIsOpen(true);
      }
    };

    void runCheck();

    return () => {
      active = false;
    };
  }, [user?.sub, loading]);

  if (!user?.sub || !isOpen) return null;

  return (
    <MandatoryPwnedPasswordModal
      isOpen={isOpen}
      pwnedCount={pwnedCount}
      userEmail={user.email}
      userId={user.sub}
      onSuccess={() => {
        setIsOpen(false);
        setPwnedCount(0);
      }}
      onSignOut={async () => {
        setIsOpen(false);
        await forceSignOut();
      }}
    />
  );
};

export default PwnedPasswordGuard;
