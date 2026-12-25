-- Talen Shop : « Événements à la une » et « À savoir » deviennent de vrais articles
-- (page de lecture, texte complet, dates, lieu, source), gérés depuis l'admin (Annonces).
ALTER TABLE "posts" ADD COLUMN "slug" TEXT,
ADD COLUMN "body" TEXT,
ADD COLUMN "category" TEXT,
ADD COLUMN "eventDate" TIMESTAMP(3),
ADD COLUMN "eventEndDate" TIMESTAMP(3),
ADD COLUMN "eventTime" TEXT,
ADD COLUMN "location" TEXT,
ADD COLUMN "sourceName" TEXT,
ADD COLUMN "sourceUrl" TEXT,
ADD COLUMN "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX "posts_slug_key" ON "posts"("slug");

-- Les anciennes annonces de démonstration gardent une adresse et passent en brouillon
-- (rien n'est supprimé : vous pouvez les republier depuis l'admin).
UPDATE "posts" SET "slug" = 'annonce-' || substr("id", 1, 8), "publishedAt" = "createdAt", "status" = 'BROUILLON';

-- 5 événements à la une et 5 informations à savoir (Burkina Faso, décembre 2026)
INSERT INTO "posts" ("id", "kind", "slug", "title", "category", "description", "body", "imageUrl", "eventDate", "eventEndDate", "eventTime", "location", "sourceName", "sourceUrl", "publishedAt", "buttonText", "linkUrl", "status", "position", "updatedAt") VALUES
  (gen_random_uuid()::text, 'A_LA_UNE', 'fespaco-2027-30e-edition', 'FESPACO 2027 : la 30e édition se prépare', 'Cinéma', 'Du 20 au 27 mars 2027, Ouagadougou redevient la capitale du cinéma africain. Le Togo est le pays invité d''honneur.', 'Le Festival panafricain du cinéma et de la télévision de Ouagadougou fête sa 30e édition du 20 au 27 mars 2027. L''affiche et le spot officiels ont été présentés le 8 décembre 2026 à Ouagadougou, en présence du ministre en charge de la Culture et du directeur général de l''Agence burkinabè du cinéma et de l''audiovisuel (ABCA).

## Le thème et le pays invité
Cette édition a pour thème « Cinéma d''Afrique et développement endogène », qui sera aussi le sujet d''un colloque pendant le festival. Le Togo est le pays invité d''honneur.

## Des films par centaines
Selon les organisateurs, 1 405 films ont été inscrits, dont 116 films burkinabè, soit plus que lors de l''édition précédente. Quatorze jurys et 60 jurés les départageront. Le cinéaste Dany Kouyaté, Étalon d''or de Yennenga 2025, présidera le jury des longs métrages de fiction.

## Ce qui change
Parmi les nouveautés annoncées : un « campus FESPACO » qui réunit les écoles de cinéma de la sous-région, des expositions photo, un prix Hampâté Bâ pour les films en langues africaines et un prix du patrimoine.

## Le conseil Talen
Notez les dates dès maintenant : pendant le FESPACO, la ville vit au rythme des projections, des rencontres et des soirées. Pensez à réserver tôt votre logement et vos déplacements si vous venez d''une autre ville.', '/assets/actualites/fespaco-2027.jpg', TIMESTAMP '2027-03-20 00:00:00', TIMESTAMP '2027-03-27 00:00:00', NULL, 'Ouagadougou', 'Lefaso.net', 'https://lefaso.net/Burkina-Cinema-Le-visuel-de-l-edition-2027-du-FESPACO-devoile', TIMESTAMP '2026-12-08 00:00:00', NULL, NULL, 'PUBLIE', -100, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A_LA_UNE', 'lubya-star-en-concert-au-siao', 'Lubya Star en concert au SIAO', 'Musique', 'Le 26 décembre, Lubya Star monte sur la scène du SIAO pour un grand concert de fin d''année.', 'Le samedi 26 décembre 2026, l''artiste Lubya Star donne un concert au SIAO, à Ouagadougou. C''est l''un des rendez-vous musicaux de cette fin d''année.

## Qui est Lubya Star ?
Lubya Star fait partie des figures montantes de la musique burkinabè. Il est aussi connu pour mettre en avant la culture gourmantché dans ses chansons et sur scène.

## Ce qu''il a promis
Dans une interview accordée à Lefaso.net, l''artiste est revenu sur ses préparatifs, sur sa volonté de remplir la salle et sur les surprises qu''il réserve au public. Il en a aussi profité pour adresser un message aux mélomanes.

## Infos pratiques
L''heure d''ouverture des portes et le prix des billets n''ont pas été précisés dans l''article. Suivez les pages de l''artiste et des organisateurs pour les dernières informations avant de vous déplacer.', '/assets/actualites/lubya-star.jpg', TIMESTAMP '2026-12-26 00:00:00', NULL, NULL, 'SIAO, Ouagadougou', 'Lefaso.net', 'https://lefaso.net/Musique-Lubya-Star-se-confie-sur-son-concert-du-26-decembre-2026', TIMESTAMP '2026-12-17 00:00:00', NULL, NULL, 'PUBLIE', -99, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A_LA_UNE', 'reveillon-dj-yacou-a-yagma', 'Réveillon : DJ Yacou à l''honneur à Yagma', 'Fête', 'Pour passer en 2027, Yagma accueille DJ Yacou le 31 décembre pour une nuit de musique samo et de partage.', 'Le 31 décembre 2026, le quartier de Yagma, à Ouagadougou, fête le passage à la nouvelle année en musique avec DJ Yacou en tête d''affiche.

## Une soirée autour de la musique samo
DJ Yacou est un artiste issu de la communauté samo. Les organisateurs présentent la soirée comme une nuit de fête, de partage et de promotion de la culture samo.

## Ouverte à tous
Dans une seconde annonce, les organisateurs invitent les Samo, mais aussi toutes les autres communautés, à venir célébrer ensemble la fin de l''année.

## Infos pratiques
Le lieu exact dans Yagma, l''horaire et le prix d''entrée n''ont pas encore été rendus publics. Restez attentifs aux annonces des organisateurs dans les prochains jours.', '/assets/actualites/reveillon-yagma.jpg', TIMESTAMP '2026-12-31 00:00:00', NULL, 'Nuit du réveillon', 'Yagma, Ouagadougou', 'Lefaso.net', 'https://lefaso.net/Reveillon-en-musique-DJ-Yacou-a-l-honneur-a-Yagma-le-31-decembre-prochain', TIMESTAMP '2026-11-29 00:00:00', NULL, NULL, 'PUBLIE', -98, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A_LA_UNE', 'semaine-du-souvenir-de-l-esclavage', 'Une Semaine du souvenir de l''esclavage', 'Mémoire & culture', 'Du 5 au 12 janvier 2027, première édition d''une semaine annuelle d''activités culturelles, éducatives et scientifiques.', 'Le Burkina Faso aura désormais chaque année une semaine consacrée au souvenir de l''esclavage et des traites orientale et transatlantique. Le décret qui l''institue a été adopté en Conseil des ministres le jeudi 17 décembre 2026.

## Première édition en janvier
La première édition se tiendra du 5 au 12 janvier 2027. Elle proposera des activités culturelles, éducatives et scientifiques, organisées par l''Institut Farafina des peuples noirs.

## Pourquoi cette semaine ?
Les objectifs annoncés sont d''honorer la mémoire des victimes, d''enseigner cette histoire aux jeunes générations, de rapprocher les communautés africaines et leurs diasporas, et de créer un cadre durable pour les commémorations et la recherche historique.

## Pour les jeunes
C''est une bonne occasion d''apprendre, en famille ou à l''école, une page importante de l''histoire de l''Afrique. Le programme détaillé des activités sera communiqué par les organisateurs.', '/assets/actualites/semaine-souvenir.jpg', TIMESTAMP '2027-01-05 00:00:00', TIMESTAMP '2027-01-12 00:00:00', NULL, 'Burkina Faso', 'Benin Web TV', 'https://beninwebtv.bj/en/burkina-faso-to-hold-annual-week-commemorating-slavery/', TIMESTAMP '2026-12-18 00:00:00', NULL, NULL, 'PUBLIE', -97, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A_LA_UNE', 'ligue-de-la-souverainete-football', 'Ligue de la Souveraineté : coup d''envoi en janvier', 'Sport', 'Nouvelle compétition de football : 20 équipes, deux poules à Ouagadougou et Bobo-Dioulasso, de janvier à juin 2027.', 'La première édition de la Ligue de la Souveraineté, une nouvelle compétition de football, doit démarrer en janvier 2027. Elle a été présentée le 24 octobre 2026 à Ouagadougou.

## Le format
Une phase pilote d''environ six mois, jusqu''en juin 2027, réunira 20 équipes réparties en deux poules de dix, l''une à Ouagadougou et l''autre à Bobo-Dioulasso. La compétition vient compléter le championnat national.

## Des chances pour les talents des régions
L''objectif affiché est de donner plus de place aux talents des 17 régions du pays. Chaque équipe comptera 30 joueurs et sept encadreurs, soit 740 emplois directs prévus. Au moins la moitié des titulaires devront être des joueurs locaux, résidant depuis au moins six mois.

## Côté joueurs
Un salaire minimum de 200 000 FCFA par mois a été annoncé pour les athlètes retenus. Le projet s''inscrit dans l''Initiative présidentielle pour la relève et la promotion de l''élite sportive.

## À suivre
Le calendrier des matchs et la liste des équipes seront à surveiller dès les premières semaines de janvier.', '/assets/actualites/ligue-souverainete.jpg', TIMESTAMP '2027-01-01 00:00:00', TIMESTAMP '2027-06-30 00:00:00', 'De janvier à juin 2027', 'Ouagadougou et Bobo-Dioulasso', 'Benin Web TV', 'https://beninwebtv.bj/burkina-faso-20-equipes-attendues-en-janvier-pour-la-ligue-de-la-souverainete/', TIMESTAMP '2026-10-26 00:00:00', NULL, NULL, 'PUBLIE', -96, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A_SAVOIR', 'le-bbda-fete-ses-40-ans', 'Le BBDA fête ses 40 ans', 'Culture', 'Plus de 38 000 artistes adhérents et près de 195 000 œuvres enregistrées depuis 1985.', 'Le Bureau burkinabè du droit d''auteur (BBDA) a célébré ses 40 ans le vendredi 27 novembre 2026 à Ouagadougou, lors de la Nuit du droit d''auteur. La soirée clôturait aussi la 8e Rentrée du droit d''auteur.

## À quoi sert le BBDA ?
C''est l''organisme qui gère les droits des créateurs au Burkina Faso : il veille à ce que les artistes soient payés quand leurs œuvres sont utilisées, soutient la culture et met en place une protection sociale pour les créateurs.

## Les chiffres depuis 1985
Le BBDA compte plus de 38 000 adhérents et près de 195 000 œuvres enregistrées. La musique arrive en tête avec plus de 23 000 adhérents et 124 000 œuvres. Les arts graphiques et plastiques totalisent plus de 32 000 œuvres et la littérature environ 22 000.

## Ce qui a été annoncé
La Mutuelle des créateurs d''œuvres, destinée à la protection sociale des artistes, a été officiellement lancée. Un colloque international de deux jours a aussi réuni plus de 400 participants autour des plateformes numériques et de l''intelligence artificielle.

## Pourquoi c''est important pour toi
Si tu écris, chantes, dessines ou filmes, t''inscrire au BBDA est le moyen de protéger tes créations et d''être rémunéré quand elles sont diffusées.', '/assets/actualites/bbda-40-ans.jpg', NULL, NULL, NULL, 'Ouagadougou', 'Lefaso.net', 'https://lefaso.net/40-ans-du-BBDA-Plus-de-38-000-adherents-et-195-000-oeuvres-enregistres-depuis', TIMESTAMP '2026-11-29 00:00:00', NULL, NULL, 'PUBLIE', -100, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A_SAVOIR', 'yacine-garane-visage-affiche-fespaco-2027', 'Yacine Garané, le visage de l''affiche du FESPACO 2027', 'Cinéma', 'Actrice et mannequin, elle incarne l''affiche officielle de la 30e édition du festival.', 'C''est le visage de l''actrice, humoriste et mannequin Yacine Garané qui figure sur l''affiche officielle du 30e FESPACO, prévu du 20 au 27 mars 2027 à Ouagadougou.

## Comment elle a été choisie
Après l''appel à visuels lancé par le festival, l''équipe du photographe Ussen Sawadogo l''a contactée pour une séance photo. C''est ce travail que le comité de sélection a retenu.

## Son parcours
Après le bac, elle a étudié le journalisme puis les sciences de l''information et de la communication. Passionnée de mannequinat depuis l''enfance, elle a ensuite rejoint une agence. Côté cinéma, elle a été formée par l''association « Les Elles du cinéma » après un casting, puis a décroché son premier grand rôle.

## Son message
Elle explique que le talent seul ne suffit pas : il faut aussi se faire une place, encaisser les refus et saisir les rares occasions. Son ambition : devenir une actrice accomplie avec une carrière internationale.', '/assets/actualites/affiche-fespaco.jpg', NULL, NULL, NULL, 'Ouagadougou', 'Lefaso.net', 'https://lefaso.net/Burkina-Cinema-Yacine-Garane-un-visage-qui-incarne-l-affiche-officielle-du', TIMESTAMP '2026-12-16 00:00:00', NULL, NULL, 'PUBLIE', -99, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A_SAVOIR', 'nakoarba-gagne-jeunes-talents-humour', 'Nakoarba remporte « Jeunes talents humour »', 'Humour', 'Le jeune humoriste s''impose parmi onze finalistes et repart avec un million de FCFA.', 'Souleymane Nakoarba, dit Nakoarba, a gagné la deuxième édition du concours « Jeunes talents humour », dont la finale s''est déroulée le samedi 12 décembre 2026 à Ouagadougou.

## Le palmarès
Nakoarba remporte un chèque d''un million de FCFA. Buulal et Elie complètent le podium et se partagent 300 000 FCFA. Le gagnant bénéficiera aussi d''un accompagnement tout au long de l''année, jusqu''à la prochaine édition.

## Un concours qui attire
Plus de 80 candidats s''étaient inscrits, venus de Ouagadougou, Koudougou, Tenkodogo et Kaya. Onze humoristes se sont affrontés en finale.

## Qui organise ?
Le concours est porté par le Collectif des architectes du rire (CAR), dirigé par l''humoriste Moussa Petit Sergent, avec le soutien d''une marque de boisson partenaire.

## Et toi ?
Tu fais rire tes amis ? Garde un œil sur la prochaine édition : c''est une vraie porte d''entrée pour les jeunes humoristes.', '/assets/actualites/jeunes-talents-humour.jpg', NULL, NULL, NULL, 'Ouagadougou', 'Lefaso.net', 'https://lefaso.net/Burkina-Nakoarba-remporte-la-deuxieme-edition-du-concours-Jeunes-talents-humour', TIMESTAMP '2026-12-13 00:00:00', NULL, NULL, 'PUBLIE', -98, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A_SAVOIR', 'journee-doupi-patrimoine-toussian', 'Journée DOUPI : les jeunes au cœur du patrimoine toussian', 'Culture', 'Ateliers de cuisine, de danse et débats pour transmettre la culture toussian aux plus jeunes.', 'La troisième Journée DOUPI s''est tenue le dimanche 20 décembre 2026 à Ouagadougou. Organisée par l''Association de solidarité Soupi, elle met en valeur l''identité culturelle toussian. Cette édition était dédiée aux enfants et aux jeunes.

## Le thème
« La jeunesse s''approprie le patrimoine culturel au service du développement local » : l''idée est que les traditions peuvent aussi nourrir l''artisanat, la cuisine, la danse et même l''innovation.

## Au programme
Des ateliers d''art culinaire, des ateliers de danse et un panel de spécialistes sur les liens entre patrimoine culturel et économie.

## Les messages aux jeunes
Apprendre la langue toussian, écouter les anciens, documenter les traditions et utiliser les réseaux sociaux pour partager des valeurs comme le respect, la solidarité et le vivre-ensemble. Les organisateurs veulent faire de DOUPI un rendez-vous durable de transmission entre générations.', '/assets/actualites/journee-doupi.jpg', NULL, NULL, NULL, 'Ouagadougou', 'Lefaso.net', 'https://lefaso.net/Burkina-Faso-La-Journee-DOUPI-mise-sur-la-jeunesse-pour-preserver-et-valoriser', TIMESTAMP '2026-12-20 00:00:00', NULL, NULL, 'PUBLIE', -97, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A_SAVOIR', 'pouni-projet-formalisation-secteur-informel', 'Pouni : un projet pour organiser 10 500 acteurs de l''informel', 'Économie', 'La Chambre de commerce lance un projet de 36 mois : coopératives, formations et accès au financement.', 'La Chambre de commerce et d''industrie du Burkina Faso (CCI-BF) a lancé le lundi 21 décembre 2026, dans la commune de Pouni (province du Sanguié), le Projet de formalisation du secteur informel (PFSI). Pouni est la commune pilote.

## Pour qui ?
Le projet vise 10 500 acteurs répartis dans les 21 villages de la commune, soit environ 500 par village, avec une attention particulière pour les jeunes et les femmes. Sont concernés l''agriculture, l''élevage, l''aviculture, la pisciculture, l''artisanat, le commerce et la transformation agroalimentaire.

## Comment ça marche ?
Sur 36 mois, le projet commence par un diagnostic des activités de la commune, puis crée 20 coopératives ou groupements d''intérêt économique et forme 500 acteurs. Viennent ensuite le conseil, l''accès à la microfinance, des équipements et une centrale d''achat et de vente. Des études sont aussi prévues pour transformer le riz, le maïs, le karité, la mangue et le lait.

## L''objectif
Passer d''activités isolées à une économie locale plus structurée, qui crée des richesses et des emplois sur place. La CCI-BF souhaite ensuite étendre le modèle à d''autres communes.

## Pourquoi c''est utile
Une activité formalisée accède plus facilement au crédit, aux marchés et aux formations : un vrai coup de pouce pour les petits commerces et les jeunes entrepreneurs.', '/assets/actualites/formalisation-pouni.jpg', NULL, NULL, NULL, 'Pouni, province du Sanguié', 'Lefaso.net', 'https://lefaso.net/Burkina-Pouni-La-CCI-BF-lance-un-projet-de-formalisation-du-secteur-informel', TIMESTAMP '2026-12-21 00:00:00', NULL, NULL, 'PUBLIE', -96, CURRENT_TIMESTAMP);
