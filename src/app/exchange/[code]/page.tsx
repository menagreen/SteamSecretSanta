import Link from "next/link";
import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  ExchangeClient,
  type AdminAssignmentView,
  type ExchangeDetail,
  type MyAssignmentView,
  type WishlistItemView,
} from "@/components/ExchangeClient";

const USER_PUBLIC_SELECT = {
  id: true,
  steamId: true,
  personaName: true,
  avatarUrl: true,
  profileUrl: true,
} as const;

async function ExchangeContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalizedCode = code.trim().toUpperCase();

  const exchange = await prisma.exchange.findUnique({
    where: { code: normalizedCode },
    include: {
      admin: { select: USER_PUBLIC_SELECT },
      participants: {
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: USER_PUBLIC_SELECT },
          wishlistItems: {
            orderBy: [
              { isFavorite: "desc" },
              { eligible: "desc" },
              { priceCents: "asc" },
            ],
          },
        },
      },
    },
  });

  if (!exchange) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-[2rem] font-semibold tracking-[-0.02em] text-[var(--forest)]">
          Intercambio no encontrado
        </h1>
        <p className="text-step-body mt-3 text-[var(--text-muted)]">
          Revisa que el código de invitación sea correcto o pide un enlace nuevo
          al organizador.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="text-step-body ui-transition inline-flex rounded-md bg-[var(--forest)] px-5 py-2.5 font-medium text-[var(--forest-ink)] hover:bg-[var(--crimson)]"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  const sessionUser = await getSessionUser();
  const isAdmin = sessionUser?.userId === exchange.adminId;
  const myParticipant = sessionUser
    ? exchange.participants.find((p) => p.userId === sessionUser.userId) ?? null
    : null;

  const initialMyWishlistItems: WishlistItemView[] = myParticipant
    ? myParticipant.wishlistItems.map((item) => ({
        id: item.id,
        appId: item.appId,
        name: item.name,
        headerImage: item.headerImage,
        priceCents: item.priceCents,
        currency: item.currency,
        formattedPrice: item.formattedPrice,
        discountPercent: item.discountPercent,
        eligible: item.eligible,
        isFavorite: item.isFavorite,
        isHidden: item.isHidden,
        storeUrl: item.storeUrl,
      }))
    : [];

  let myAssignment: MyAssignmentView | undefined = undefined;
  let myIncomingGiftStatus:
    | { giftScheduled: boolean; giftScheduledAt: string | null }
    | undefined = undefined;
  let allAssignments: AdminAssignmentView[] | undefined = undefined;

  if (exchange.drawnAt && sessionUser) {
    if (isAdmin) {
      const rawAll = await prisma.assignment.findMany({
        where: { exchangeId: exchange.id },
        include: {
          giver: {
            include: { user: { select: USER_PUBLIC_SELECT } },
          },
          receiver: {
            include: {
              user: { select: USER_PUBLIC_SELECT },
              wishlistItems: {
                where: { isHidden: false },
                orderBy: [
                  { isFavorite: "desc" },
                  { eligible: "desc" },
                  { priceCents: "asc" },
                ],
              },
            },
          },
        },
      });
      allAssignments = rawAll.map((a) => ({
        id: a.id,
        giftScheduled: a.giftScheduled,
        giftScheduledAt: a.giftScheduledAt
          ? a.giftScheduledAt.toISOString()
          : null,
        giver: { id: a.giver.id, user: a.giver.user },
        receiver: {
          id: a.receiver.id,
          user: a.receiver.user,
          wishlistItems: a.receiver.wishlistItems,
        },
      }));
    }

    if (myParticipant) {
      const rawMy = await prisma.assignment.findUnique({
        where: { giverParticipantId: myParticipant.id },
        include: {
          receiver: {
            include: {
              user: { select: USER_PUBLIC_SELECT },
              wishlistItems: {
                where: { isHidden: false },
                orderBy: [
                  { isFavorite: "desc" },
                  { eligible: "desc" },
                  { priceCents: "asc" },
                ],
              },
            },
          },
        },
      });
      if (rawMy) {
        myAssignment = {
          id: rawMy.id,
          giftScheduled: rawMy.giftScheduled,
          giftScheduledAt: rawMy.giftScheduledAt
            ? rawMy.giftScheduledAt.toISOString()
            : null,
          receiver: {
            id: rawMy.receiver.id,
            user: rawMy.receiver.user,
            wishlistItems: rawMy.receiver.wishlistItems,
          },
        };
      }

      const incoming = await prisma.assignment.findUnique({
        where: { receiverParticipantId: myParticipant.id },
        select: {
          giftScheduled: true,
          giftScheduledAt: true,
        },
      });
      myIncomingGiftStatus = {
        giftScheduled: Boolean(incoming?.giftScheduled),
        giftScheduledAt: incoming?.giftScheduledAt
          ? incoming.giftScheduledAt.toISOString()
          : null,
      };
    }
  }

  const initialExchange: ExchangeDetail = {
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
    adminId: exchange.adminId,
    admin: exchange.admin,
    participants: exchange.participants.map(({ wishlistItems, ...p }) => ({
      id: p.id,
      exchangeId: p.exchangeId,
      userId: p.userId,
      confirmed: p.confirmed,
      wishlistStatus: p.wishlistStatus,
      wishlistSyncedAt: p.wishlistSyncedAt
        ? p.wishlistSyncedAt.toISOString()
        : null,
      user: p.user,
      wishlistCount: wishlistItems.filter((item) => !item.isHidden).length,
      eligibleWishlistCount: wishlistItems.filter((item) => !item.isHidden && item.eligible)
        .length,
    })),
    isAdmin,
    isParticipant: myParticipant !== null,
    myParticipantId: myParticipant?.id ?? null,
    ...(myAssignment ? { myAssignment } : {}),
    ...(myIncomingGiftStatus ? { myIncomingGiftStatus } : {}),
    ...(allAssignments ? { allAssignments } : {}),
  };

  return (
    <ExchangeClient
      user={sessionUser}
      initialExchange={initialExchange}
      initialMyWishlistItems={initialMyWishlistItems}
    />
  );
}

export default function ExchangePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <p className="text-step-body text-[var(--text-muted)]">
            Cargando intercambio...
          </p>
        </div>
      }
    >
      <ExchangeContent params={params} />
    </Suspense>
  );
}
