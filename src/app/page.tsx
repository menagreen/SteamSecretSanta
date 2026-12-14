import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HomeClient, type ExchangeSummary } from "@/components/HomeClient";

async function HomeContent() {
  const user = await getSessionUser();

  let initialExchanges: ExchangeSummary[] = [];

  if (user) {
    const exchanges = await prisma.exchange.findMany({
      where: {
        OR: [
          { adminId: user.userId },
          { participants: { some: { userId: user.userId } } },
        ],
      },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            participants: true,
          },
        },
        participants: {
          where: { userId: user.userId },
          select: {
            id: true,
          },
        },
      },
    });

    initialExchanges = exchanges.map((exchange) => ({
      id: exchange.id,
      code: exchange.code,
      title: exchange.title,
      description: exchange.description,
      minPriceCents: exchange.minPriceCents,
      maxPriceCents: exchange.maxPriceCents,
      currency: exchange.currency,
      countryCode: exchange.countryCode,
      eventDate: exchange.eventDate.toISOString(),
      registrationOpen: exchange.registrationOpen,
      drawnAt: exchange.drawnAt ? exchange.drawnAt.toISOString() : null,
      participantCount: exchange._count.participants,
      isAdmin: exchange.adminId === user.userId,
      isParticipant: exchange.participants.length > 0,
    }));
  }

  return <HomeClient user={user} initialExchanges={initialExchanges} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <p className="text-step-body text-[var(--text-muted)]">
            Cargando...
          </p>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
