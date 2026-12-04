/**
 * CODEPILOTX STUDIO — Firebase Cloud Sync (Firestore)
 * Syncs client invitations, uploaded photos, chunked MP3s, and guest RSVPs
 * across all devices (PC Studio <-> Mobile Guest Links).
 */

(function (global) {
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyBMDzPMhqknk6VZo6vfdeo5lMpthgQJx3Q",
    authDomain: "codepilotx-weddings-rv.firebaseapp.com",
    projectId: "codepilotx-weddings-rv",
    storageBucket: "codepilotx-weddings-rv.firebasestorage.app",
    messagingSenderId: "253421168153",
    appId: "1:253421168153:web:757e8099fa72357799ac88"
  };

  let db = null;
  function getDb() {
    if (db) return db;
    if (!global.firebase || !global.firebase.firestore) return null;
    if (!global.firebase.apps.length) {
      global.firebase.initializeApp(FIREBASE_CONFIG);
    }
    db = global.firebase.firestore();
    return db;
  }

  const CHUNK_SIZE = 550000; // ~550KB per Firestore doc (safely under 1MB limit)

  global.CodepilotxCloud = {
    isReady() {
      return Boolean(getDb());
    },

    async saveClient(client) {
      const firestore = getDb();
      if (!firestore || !client || !client.slug) return false;
      try {
        const copy = JSON.parse(JSON.stringify(client));
        const audio = copy.content?.audioSrc || "";
        let audioChunkCount = 0;

        if (audio.startsWith("data:") && audio.length > CHUNK_SIZE) {
          const chunks = [];
          for (let i = 0; i < audio.length; i += CHUNK_SIZE) {
            chunks.push(audio.slice(i, i + CHUNK_SIZE));
          }
          audioChunkCount = chunks.length;
          await Promise.all(
            chunks.map((chunk, idx) =>
              firestore.collection("client_media").doc(`${copy.slug}_audio_${idx}`).set({ data: chunk })
            )
          );
          copy.content.audioSrc = `cloud-chunked://${copy.slug}`;
        }

        copy._audioChunkCount = audioChunkCount;
        copy._updatedAt = Date.now();
        await firestore.collection("clients").doc(copy.slug).set(copy);
        return true;
      } catch (err) {
        console.warn("Cloud save failed:", err);
        return false;
      }
    },

    async loadAllClients() {
      const firestore = getDb();
      if (!firestore) return null;
      try {
        const snap = await firestore.collection("clients").get();
        if (snap.empty) return [];
        const list = [];
        for (const doc of snap.docs) {
          const data = doc.data();
          if (data._audioChunkCount > 0 && String(data.content?.audioSrc || "").startsWith("cloud-chunked://")) {
            data.content.audioSrc = await this.loadChunkedAudio(data.slug, data._audioChunkCount);
          }
          list.push(data);
        }
        return list;
      } catch (err) {
        console.warn("Cloud loadAll failed:", err);
        return null;
      }
    },

    async loadClient(slug) {
      const firestore = getDb();
      if (!firestore || !slug) return null;
      try {
        const doc = await firestore.collection("clients").doc(slug).get();
        if (!doc.exists) return null;
        const data = doc.data();
        if (data._audioChunkCount > 0 && String(data.content?.audioSrc || "").startsWith("cloud-chunked://")) {
          data.content.audioSrc = await this.loadChunkedAudio(data.slug, data._audioChunkCount);
        }
        return data;
      } catch (err) {
        console.warn("Cloud loadClient failed:", err);
        return null;
      }
    },

    async loadChunkedAudio(slug, count) {
      const firestore = getDb();
      if (!firestore) return "";
      try {
        const parts = await Promise.all(
          Array.from({ length: count }, (_, idx) =>
            firestore.collection("client_media").doc(`${slug}_audio_${idx}`).get()
          )
        );
        return parts.map((p) => (p.exists ? p.data().data : "")).join("");
      } catch (_) {
        return "";
      }
    },

    async deleteClient(slug) {
      const firestore = getDb();
      if (!firestore || !slug) return;
      try {
        await firestore.collection("clients").doc(slug).delete();
      } catch (_) {}
    },

    async saveRsvp(clientId, entry) {
      const firestore = getDb();
      if (!firestore || !clientId) return;
      try {
        await firestore.collection("rsvps").doc(entry.id).set({ ...entry, clientId });
      } catch (_) {}
    },

    async loadRsvps(clientId) {
      const firestore = getDb();
      if (!firestore || !clientId) return [];
      try {
        const snap = await firestore.collection("rsvps").where("clientId", "==", clientId).get();
        return snap.docs.map((d) => d.data());
      } catch (_) {
        return [];
      }
    },

    async saveCustomTemplate(tpl) {
      const firestore = getDb();
      if (!firestore || !tpl || !tpl.id) return false;
      try {
        await firestore.collection("custom_templates").doc(tpl.id).set(tpl);
        return true;
      } catch (_) {
        return false;
      }
    },

    async loadCustomTemplates() {
      const firestore = getDb();
      if (!firestore) return [];
      try {
        const snap = await firestore.collection("custom_templates").get();
        return snap.docs.map((d) => d.data());
      } catch (_) {
        return [];
      }
    }
  };
})(window);
