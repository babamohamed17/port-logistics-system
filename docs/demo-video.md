# PortFlow — Script vidéo de démonstration

> Guide oral pour enregistrer une démo de 8 à 10 minutes devant le jury ou l'encadrant.  
> Comptes de test (mot de passe : **password**) : `admin` · `agent1` · `client1`

---

## Avant d'enregistrer

1. Lancer la stack : `docker-compose up`
2. Lancer le frontend : `cd dashboard && npm run dev`
3. Ouvrir **http://localhost:5173**
4. Vérifier que les données seed sont chargées (conteneurs, clients visibles)
5. Préparer un numéro de conteneur pour le gate-in (ex. `DEMOU1234567`) et un slot libre

**Conseils vidéo :** plein écran, notifications désactivées, parler lentement, tester une fois sans enregistrer.

---

## Version complète (~8–10 min)

### 1. Introduction (30 s) — **commencer ici**

**Montrez :** page de login ou écran d'accueil PORT OPS.

**Dites :**

Bonjour. Je présente PortFlow, notre plateforme de gestion terminal à conteneurs. C'est une application web React connectée à des microservices Spring Boot et MySQL. Trois profils l'utilisent : administrateur, agent et client. Je vais montrer le parcours complet en quelques minutes.

---

### 2. Connexion admin + Dashboard (1 min 30)

**Montrez :** login `admin` / `password` → **Dashboard** (`/`).

**Dites :**

Je me connecte en tant qu'administrateur. Voici le tableau de bord : KPIs du terminal, occupation du parc, graphiques de flux, activité en direct et widget ETA. Cet écran répond à la question : qu'est-ce qui se passe au terminal maintenant ? Les chiffres se mettent à jour en temps réel grâce aux événements SSE quand un agent fait une opération.

**Faites défiler** lentement : KPIs, graphiques, widget ETA.

---

### 3. Prédiction ETA — moment IA (1 min)

**Montrez :** widget ETA sur le dashboard (distance, vitesse, météo, trafic → lancer la prédiction).

**Dites :**

Ici, l'administrateur ou l'agent peut tester la prédiction d'heure d'arrivée. Je saisis distance, vitesse, météo et trafic. La requête passe par la Gateway, puis operations-service appelle le micro-service Python FastAPI avec le modèle Random Forest. Le résultat s'affiche avec un score de confiance. L'IA est un service séparé, mais intégré dans la même interface.

**Phrase à retenir :** *Je saisis, Java appelle Python, le modèle répond, l'écran affiche.*

---

### 4. Opérations — Gate-In (2 min) — **le plus important**

**Montrez :** menu **Operations** (`/operations`) → formulaire **Gate In**.

**Dites :**

L'écran Opérations est le cœur métier. Quatre actions : gate-in, gate-out, affectation navire et déplacement. Je fais un gate-in : je saisis un numéro de conteneur, la taille, le type, le client et un emplacement libre.

**Exécutez le gate-in**, puis :

Le système enregistre un mouvement immuable, met le conteneur en IN_YARD et marque le slot comme occupé. Un événement SSE est envoyé au dashboard.

**Revenez au Dashboard** et montrez que l'activité / les KPIs ont changé.

Sans recharger la page, le tableau de bord se met à jour. C'est la preuve du temps réel et de la traçabilité.

**Phrase à retenir :** *Gate-in = conteneur + slot + mouvement + notification.*

---

### 5. Mouvements + Parc (1 min)

**Montrez :** **Movement History** (`/movements`) puis **Yard** (`/yard`).

**Dites :**

Dans l'historique des mouvements, chaque action est horodatée et ne peut pas être modifiée — c'est l'audit du terminal. Dans le parc, on voit les emplacements occupés ou libres, y compris celui qu'on vient d'affecter.

---

### 6. File d'opérations (45 s)

**Montrez :** **Operations Queue** (`/agent-queue`).

**Dites :**

La file d'opérations centralise le travail des agents : demandes clients en attente, exceptions, conflits de slots. Le dashboard surveille ; la file, c'est là qu'on agit.

---

### 7. Profil CLIENT — isolation des données (1 min 30)

**Déconnectez-vous**, connectez-vous en `client1` / `password`.

**Montrez :** redirection vers **Client home** (`/client-home`).

**Dites :**

Le client ne voit pas le dashboard admin. Il arrive sur son portail isolé : uniquement ses conteneurs, ses KPIs et ses demandes. Tout est filtré par son identifiant dans le JWT. Il ne peut pas modifier le parc directement.

**Montrez :** **Client requests** — soumettre une demande.

Le client peut soumettre une demande au terminal ; elle apparaîtra dans la file de l'agent.

**Phrase à retenir :** *Le client ne voit que ses données.*

---

### 8. Conclusion (30 s)

**Dites :**

En résumé : PortFlow couvre le cycle de vie des conteneurs, le parc, la planification, les KPIs et la prédiction ETA par IA. Trois rôles, une seule application, une architecture microservices derrière. Merci.

---

## Version courte (~5 min)

Si le temps est limité, gardez uniquement :

1. Introduction  
2. Login admin → Dashboard  
3. Widget ETA  
4. Gate-In → retour Dashboard (SSE)  
5. Login client → Client home  
6. Conclusion  

---

## Phrases clés à mémoriser

| Moment | Phrase |
|--------|--------|
| Début | *Trois rôles, un terminal, une plateforme microservices* |
| Dashboard | *Vue globale + temps réel SSE* |
| Operations | *Gate-in = conteneur + slot + mouvement* |
| ETA | *React → Java → Python → résultat* |
| Client | *Il ne voit que ses données* |

---

## Erreurs à éviter

- Ne commencez pas au milieu d'une page — toujours par le **login**
- Préparez un **numéro de conteneur** et un **slot libre** avant le gate-in
- Testez une fois **sans enregistrer** pour éviter les bugs en direct
- Parlez **pendant** que vous cliquez, pas après

---

## Si le jury pose une question

| Question | Réponse courte |
|----------|----------------|
| Pourquoi deux écrans d'accueil ? | Le staff surveille à `/` ; le client est redirigé vers `/client-home` pour l'isolation. |
| Dashboard vs Gouvernance ? | Dashboard = KPIs opérationnels ; Gouvernance = utilisateurs, politiques, audit. |
| Comment fonctionne le temps réel ? | SSE : le serveur pousse un événement après chaque opération ; React met à jour le dashboard. |
| Où est l'IA ? | Micro-service Python FastAPI, appelé par operations-service via la Gateway. |

---

*PortFlow — EMSI / Africa Corner (2025–2026)*
