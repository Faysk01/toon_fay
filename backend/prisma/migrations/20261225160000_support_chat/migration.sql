-- Support : assistant, questions fréquentes, conversations lecteur ↔ équipe, WhatsApp
-- CreateEnum
CREATE TYPE "SupportTicketStatus" AS ENUM ('OUVERT', 'EN_COURS', 'RESOLU');

-- CreateEnum
CREATE TYPE "SupportSender" AS ENUM ('LECTEUR', 'EQUIPE', 'SYSTEME');

-- CreateTable
CREATE TABLE "support_config" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "botName" TEXT NOT NULL DEFAULT 'Assistant Talen',
    "welcomeMessage" TEXT NOT NULL,
    "whatsappNumber" TEXT NOT NULL DEFAULT '',
    "whatsappMessage" TEXT NOT NULL DEFAULT 'Bonjour Talen, j''ai besoin d''aide.',
    "contactEmail" TEXT NOT NULL DEFAULT '',
    "chatEnabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_questions" (
    "id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_tickets" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "SupportTicketStatus" NOT NULL DEFAULT 'OUVERT',
    "assignedAdminId" TEXT,
    "agentName" TEXT,
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unreadForAgent" INTEGER NOT NULL DEFAULT 0,
    "unreadForUser" INTEGER NOT NULL DEFAULT 0,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_messages" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "sender" "SupportSender" NOT NULL,
    "agentName" TEXT,
    "adminId" TEXT,
    "text" TEXT NOT NULL,
    "clientMessageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "support_questions_isActive_position_idx" ON "support_questions"("isActive", "position");

-- CreateIndex
CREATE INDEX "support_tickets_userId_status_idx" ON "support_tickets"("userId", "status");

-- CreateIndex
CREATE INDEX "support_tickets_status_lastMessageAt_idx" ON "support_tickets"("status", "lastMessageAt");

-- CreateIndex
CREATE UNIQUE INDEX "support_messages_clientMessageId_key" ON "support_messages"("clientMessageId");

-- CreateIndex
CREATE INDEX "support_messages_ticketId_createdAt_idx" ON "support_messages"("ticketId", "createdAt");

-- AddForeignKey
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_messages" ADD CONSTRAINT "support_messages_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Réglages par défaut (modifiables dans l'admin › Support › Réglages)
INSERT INTO "support_config" ("id", "botName", "welcomeMessage", "whatsappNumber", "whatsappMessage", "contactEmail", "chatEnabled", "updatedAt")
VALUES ('default', 'Assistant Talen', 'Bonjour ! Je suis l''assistant Talen. Choisissez une question ci-dessous, ou écrivez-nous : un membre de l''équipe vous répondra.', '', 'Bonjour Talen, j''ai besoin d''aide.', '', true, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- Questions fréquentes de départ (modifiables dans l'admin)
INSERT INTO "support_questions" ("id", "question", "answer", "position") VALUES
  (gen_random_uuid()::text, 'Comment lire un épisode réservé aux membres ?', 'Les épisodes marqués « Membres » sont gratuits : il suffit de créer un compte Talen (ou de vous connecter). Ils s''ouvrent alors automatiquement.', 0),
  (gen_random_uuid()::text, 'Quand sortent les nouveaux épisodes ?', 'Cela dépend de chaque série. Les épisodes sortis cette semaine portent le badge « UP » ; touchez « S''abonner » sur la page d''une série pour la retrouver dans Ma bibliothèque.', 1),
  (gen_random_uuid()::text, 'La lecture est-elle payante ?', 'Non : la lecture sur Talen est gratuite. Seuls les produits de Talen Shop sont payants.', 2),
  (gen_random_uuid()::text, 'Comment suivre ma commande ?', 'Ouvrez Mon compte : chaque commande y apparaît avec sa référence (ex. CMD-2612-7K3Q) et son état. Le livreur vous appelle avant de passer.', 3),
  (gen_random_uuid()::text, 'Quels moyens de paiement acceptez-vous ?', 'Mobile Money (Orange Money, Moov Money, Wave, Telecel Money), virement bancaire, ou paiement à la livraison.', 4),
  (gen_random_uuid()::text, 'Combien coûte la livraison ?', 'La livraison coûte 1 500 FCFA. Elle est offerte dès 50 000 FCFA d''achat. Comptez 24 à 72 h à Ouagadougou, plus selon la ville.', 5),
  (gen_random_uuid()::text, 'J''ai oublié mon mot de passe', 'Écrivez-nous ici en étant connecté, ou par WhatsApp, en indiquant l''email de votre compte : nous vous aiderons à le récupérer.', 6),
  (gen_random_uuid()::text, 'Comment supprimer mon compte ?', 'Ouvrez Mon compte › Supprimer mon compte. La suppression est immédiate et définitive.', 7);
