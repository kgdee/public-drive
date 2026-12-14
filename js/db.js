const Supabase = (() => {
  let supabase;
  const bucketName = "files";

  function getBasePath() {
    return `projects/${PROJECT_NAME}/${currentUser.id}`;
  }

  function getStorageUrl() {
    return `${CONFIG.SUPABASE_URL}/storage/v1/object/public/files/projects/${PROJECT_NAME}/${currentUser.id}`;
  }

  function init() {
    supabase = window.supabase.createClient(
      CONFIG.SUPABASE_URL,
      CONFIG.SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
        accessToken: async () => {
          if (!currentAuthUser) return null;

          // Get the fresh Firebase JWT
          return await currentAuthUser.getIdToken();
        },
      }
    );
  }

  async function uploadFile(file, path = "") {
    try {
      if (!currentAuthUser) throw new Error("Authentication required.");

      path = `${getBasePath()}/${path}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(path, file, { upsert: true });

      if (uploadError) throw new Error(uploadError.message);

      // Get the Public URL of the uploaded file
      const { data: publicUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(path);

      console.log("Supabase: File uploaded successfully.");
      return publicUrlData.publicUrl;
    } catch (error) {
      handleError(error);
    }
  }

  async function removeFile(path = "") {
    try {
      if (!currentAuthUser) throw new Error("Authentication required.");

      path = `${getBasePath()}/${path}`;

      const { data: removeData, error: removeError } = await supabase.storage
        .from(bucketName)
        .remove([path]);

      if (removeError) throw new Error(removeError.message);

      console.log("Supabase: File removed successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  async function deleteStorageItem(path = "") {
    if (!currentAuthUser) throw new Error("Authentication required.");

    path = `${getBasePath()}/${path}`;

    const apiUrl = `https://kgdee-supabase-functions.netlify.app/.netlify/functions/delete-storage-item?bucket_name=files&path=${encodeURIComponent(
      path
    )}`;
    const response = await fetch(apiUrl, {
      method: "DELETE",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to delete storage item");
    }

    console.log("Supabase: Storage item deleted successfully.");
    return result;
  }

  return { getStorageUrl, init, uploadFile, removeFile, deleteStorageItem };
})();

const Firebase = (() => {
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  const firebaseConfig = {
    apiKey: CONFIG.FIREBASE_API_KEY,
    authDomain: CONFIG.FIREBASE_AUTH_DOMAIN,
    projectId: CONFIG.FIREBASE_PROJECT_ID,
    storageBucket: CONFIG.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: CONFIG.FIREBASE_MESSAGING_SENDER_ID,
    appId: CONFIG.FIREBASE_APP_ID,
  };

  let app;
  let db;
  let auth;

  let unsubscribe = {
    users: null,
    items: null,
    comments: null,
  };

  const basePath = `projects/${PROJECT_NAME}`;

  // Initialize Firebase
  async function init() {
    app = firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    auth = firebase.auth();

    // Check for auth custom token
    const customToken = urlParams.get("custom_token");
    if (customToken) await signInWithCustomToken(customToken);

    // Listen for auth state changes
    auth.onAuthStateChanged(async (user) => {
      await onAuthStateChanged(user);
    });
  }

  async function signInWithCustomToken(token) {
    try {
      await auth.signInWithCustomToken(token);

      // Remove token from URL bar for security/cleanliness
      const url = new URL(window.location.href);
      url.searchParams.delete("custom_token");
      window.history.replaceState({}, document.title, url.toString());
    } catch (error) {
      handleError(error);
    }
  }

  async function getUserRole() {
    const idTokenResult = await currentAuthUser.getIdTokenResult();
    return idTokenResult.claims.role;
  }

  async function logout() {
    try {
      await auth.signOut();
      notify("Logged out successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  function getCollection(name) {
    return db.collection(`projects/${PROJECT_NAME}/${name}`);
  }

  async function docExists(collectionName, id) {
    const docSnap = await getCollection(collectionName).doc(id).get();
    if (!docSnap.exists) return false;
    return true;
  }

  async function setDocument(collectionName, data = {}) {
    let docRef = null;
    const colRef = getCollection(collectionName);

    if (data.id) {
      docRef = colRef.doc(data.id);
      delete data.id;
    } else {
      docRef = colRef.doc();
    }

    const fileUploads = [];

    // Replace any property value containing file with pre-made url and setup the actual file uploads
    for (const key of Object.keys(data)) {
      const isFile = data[key] instanceof File;
      if (isFile) {
        const file = data[key];
        const extension = getFileExtension(file);
        const fileName = `${key}${extension}`;
        const path = `${collectionName}/${docRef.id}/${fileName}`;
        const url = `${Supabase.getStorageUrl()}/${path}`;
        data[key] = url;

        fileUploads.push({ file: file, path: path });
      }
    }

    // Replace any property value containing files with pre-made url and setup the actual file uploads
    for (const key of Object.keys(data)) {
      const areFiles =
        Array.isArray(data[key]) &&
        data[key].length > 0 &&
        data[key].every((file) => file instanceof File);

      if (areFiles) {
        const files = data[key];

        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const extension = getFileExtension(file);
          const fileName = `${key}_${i}${extension}`;
          const path = `${collectionName}/${docRef.id}/${fileName}`;
          const url = `${Supabase.getStorageUrl()}/${path}`;
          files[i] = url;

          fileUploads.push({ file: file, path: path });
        }
      }
    }

    // Upload files
    for (const fileUpload of fileUploads) {
      const { file, path } = fileUpload;
      await Supabase.uploadFile(file, path);
    }

    // // Find properties containing file and upload them
    // for (const key of Object.keys(data)) {
    //   const isFile = data[key] instanceof File;

    //   if (isFile) {
    //     const file = data[key];
    //     const fileUrl = await Supabase.uploadFile(
    //       file,
    //       `${collectionName}/${docRef.id}/image.png`
    //     );

    //     data[key] = fileUrl;
    //   }
    // }

    // // Find properties containing array of files and upload them
    // for (const key of Object.keys(data)) {
    //   const areFiles =
    //     Array.isArray(data[key]) &&
    //     data[key].length > 0 &&
    //     data[key].every((file) => file instanceof File);

    //   if (areFiles) {
    //     data[key] = await Promise.all(
    //       data[key].map(async (file, i) => {
    //         const fileUrl = await Supabase.uploadFile(
    //           file,
    //           `${collectionName}/${docRef.id}/image_${i + 1}.png`
    //         );
    //         return fileUrl;
    //       })
    //     );
    //   }
    // }

    await docRef.set(data);

    console.log("Document set successfully.");
  }

  async function syncCurrentUser() {
    try {
      const userId = currentAuthUser.uid;
      const userRef = getCollection("users").doc(userId);
      const docSnap = await userRef.get();

      let userData = {
        id: userId,
        role: await getUserRole(),
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      };

      if (docSnap.exists) {
        const docData = docSnap.data();
        userData = { ...userData, ...docData };
      } else {
        userData = {
          ...userData,
          name: currentAuthUser.displayName || generateUserName(userId),
          email: currentAuthUser.email,
        };
      }

      await userRef.set(userData, { merge: true });
      currentUser = userData;
    } catch (error) {
      handleError(error);
    }
  }

  async function getUser(userId) {
    try {
      const docSnap = await getCollection("users").doc(userId).get();

      if (docSnap.exists) {
        const docData = docSnap.data();
        const user = { id: docSnap.id, ...docData };

        return user;
      }

      return null;
    } catch (error) {
      handleError(error);
    }
  }

  function loadUser(userId, onLoaded, listenerId) {
    const userRef = getCollection("users").doc(userId);
    listenerId = listenerId || `user_${userId}`;

    if (unsubscribe[listenerId]) unsubscribe[listenerId]();
    unsubscribe[listenerId] = userRef.onSnapshot(
      (snapshot) => {
        if (snapshot.exists) {
          const docData = snapshot.data();
          const user = {
            id: snapshot.id,
            ...docData,
          };

          onLoaded(user);
        }
      },
      (error) => handleError(error)
    );
  }

  function loadUsers(onLoaded) {
    if (unsubscribe.users) unsubscribe.users();
    unsubscribe.users = getCollection("users")
      .orderBy("timestamp", "desc")
      .limit(10)
      .onSnapshot(
        (snapshot) => {
          const users = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));

          onLoaded(users);
        },
        (error) => handleError(error)
      );
  }

  async function setUser(data) {
    try {
      const userData = {
        id: data.id,
        name: data.name,
        email: data.email || null,
        avatar: data.avatar || null,
        role: data.role || null,
        bio: data.bio || null,
        banner: data.banner || null,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      };

      await setDocument("users", userData);

      notify("User set successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  async function isUserFollowed(followerId, followingId) {
    const followsQS = await getCollection("follows")
      .where("followerId", "==", followerId)
      .where("followingId", "==", followingId)
      .get();
    if (followsQS.empty) return false;
    return true;
  }

  async function followUser(followerId, followingId) {
    try {
      let followMode = true;
      const followerRef = getCollection("users").doc(followerId);
      const followingRef = getCollection("users").doc(followingId);

      const followsQS = await getCollection("follows")
        .where("followerId", "==", followerId)
        .where("followingId", "==", followingId)
        .get();

      const batch = db.batch();

      if (!followsQS.empty) {
        // Unfollow
        batch.delete(followsQS.docs[0].ref);
        followMode = false;
      } else {
        // Follow
        const followRef = getCollection("follows").doc();
        batch.set(followRef, {
          followerId: followerId,
          followingId: followingId,
          timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        });
      }

      batch.update(followerRef, {
        followingCount: firebase.firestore.FieldValue.increment(
          followMode ? 1 : -1
        ),
      });

      batch.update(followingRef, {
        followerCount: firebase.firestore.FieldValue.increment(
          followMode ? 1 : -1
        ),
      });

      await batch.commit();

      notify(`User ${!followMode ? "un" : ""}followed successfully.`);
    } catch (error) {
      handleError(error);
    }
  }

  async function deleteUser(userId) {
    const userRef = getCollection("users").doc(userId);

    try {
      // Query and delete all data associated with this user
      const postsQS = await getCollection("posts")
        .where("authorId", "==", userId)
        .get();

      const batch = db.batch();

      // Add all posts to the batch
      postsQS.forEach((doc) => {
        batch.delete(doc.ref);
      });

      // Add the user doc to the same batch
      batch.delete(userRef);

      // Commit all deletions together
      await batch.commit();

      // Delete the user from Firebase Authentication
      await auth.currentUser.delete();

      await Supabase.deleteStorageItem();

      notify("User deleted successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  function loadPosts(authorId, onLoaded) {
    let postsRef = getCollection("posts");

    if (authorId) {
      postsRef = postsRef.where("authorId", "==", authorId);
    }

    if (!currentUser || currentUser.id !== authorId) {
      postsRef = postsRef.where("visibility", "==", "public");
    }

    if (unsubscribe.posts) unsubscribe.posts();
    unsubscribe.posts = postsRef.orderBy("timestamp", "desc").onSnapshot(
      (snapshot) => {
        let posts = [];
        snapshot.forEach((doc) => {
          posts.push({ id: doc.id, ...doc.data() });
        });

        onLoaded(posts);
      },
      (error) => {
        handleError(error);
      }
    );
  }

  async function setFile(data) {
    try {
      const { id, file, parentId, icon } = data;

      const itemData = {
        ...(id ? { id } : {}),
        name: file.name,
        file: file,
        parentId: parentId,
        type: "file",
        fileType: file.type || null,
        ...(icon ? { icon } : {}),

        ...(currentUser
          ? {
              authorId: currentUser.id,
              authorName: currentUser.name,
              authorRole: currentUser.role,
              avatar: currentUser.avatar || null,
            }
          : {}),

        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      };

      await setDocument("items", itemData);

      notify("File set successfully.", itemData);
    } catch (error) {
      handleError(error);
    }
  }

  async function getItems(ancestorId) {
    let itemsRef = getCollection("items")
      .where("path", "array-contains", ancestorId)
      .orderBy("timestamp", "desc");

    try {
      const snapshot = await itemsRef.get();
      const items = snapshot.map((doc) => ({ id: doc.id, ...doc.data() }));

      return items;
    } catch (error) {
      handleError(error);
    }
  }

  function loadItems(parentId, onLoaded) {
    let itemsRef = getCollection("items")
      .where("parentId", "==", parentId)
      .orderBy("timestamp", "desc");

    if (unsubscribe.items) unsubscribe.items();
    unsubscribe.items = itemsRef.onSnapshot(
      (snapshot) => {
        let items = [];
        snapshot.forEach((doc) => {
          items.push({ id: doc.id, ...doc.data() });
        });

        onLoaded(items);
      },
      (error) => {
        handleError(error);
      }
    );
  }

  function loadItem(itemId, onLoaded, listenerId) {
    const itemRef = getCollection("items").doc(itemId);
    listenerId = listenerId || `item_${itemId}`;

    if (unsubscribe[listenerId]) unsubscribe[listenerId]();
    unsubscribe[listenerId] = itemRef.onSnapshot(
      (snapshot) => {
        if (snapshot.exists) {
          const docData = snapshot.data();
          const item = {
            id: snapshot.id,
            ...docData,
          };

          onLoaded(item);
        }
      },
      (error) => handleError(error)
    );
  }

  async function getItem(itemId) {
    try {
      const docSnap = await getCollection("items").doc(itemId).get();

      if (docSnap.exists) {
        const docData = docSnap.data();
        const item = { id: docSnap.id, ...docData };

        return item;
      }

      return null;
    } catch (error) {
      handleError(error);
    }
  }

  function loadPost(postId, onLoaded) {
    const postRef = getCollection("posts").doc(postId);

    if (unsubscribe[`post_${postId}`]) unsubscribe[`post_${postId}`]();

    unsubscribe[`post_${postId}`] = postRef.onSnapshot(
      (doc) => {
        if (doc.exists) {
          const post = { id: doc.id, ...doc.data() };
          onLoaded(post);
        } else {
          onLoaded(null);
        }
      },
      (error) => {
        handleError(error);
      }
    );
  }

  async function createPost(data) {
    try {
      const id = generateId();
      const { imageFile, ...postData } = data;

      let imageUrl = null;
      if (imageFile) {
        imageUrl = await Supabase.uploadFile(
          imageFile,
          `posts/${id}/image.png`
        );
      }

      await getCollection("posts")
        .doc(id)
        .set({
          authorId: currentUser.id,
          authorName: currentUser.name,
          avatar: currentUser.avatar || null,
          content: postData.content || "",
          ...(imageUrl ? { imageUrl } : {}),
          timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        });

      notify("Post created successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  async function getPost(postId) {
    try {
      const docSnap = await getCollection("posts").doc(postId).get();

      if (docSnap.exists) {
        const docData = docSnap.data();
        const post = { id: docSnap.id, ...docData };

        return post;
      }

      return null;
    } catch (error) {
      handleError(error);
    }
  }

  async function setPost(data) {
    try {
      const postData = {
        authorId: currentUser.id,
        authorName: currentUser.name,
        authorRole: currentUser.role,
        avatar: currentUser.avatar || null,
        ...data,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      };

      await setDocument("posts", postData);

      notify("Post set successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  async function reactPost(postId, reactType) {
    const userId = currentUser.id;
    const postRef = getCollection("posts").doc(postId);

    try {
      const reactionsQS = await getCollection("reactions")
        .where("postId", "==", postId)
        .where("userId", "==", userId)
        .get();

      const existingDoc = !reactionsQS.empty ? reactionsQS.docs[0] : null;
      const reactionRef = existingDoc
        ? existingDoc.ref
        : getCollection("reactions").doc();
      const prevReactType = existingDoc ? existingDoc.data().type : null;

      const batch = db.batch();
      const updates = {};

      if (prevReactType === reactType) {
        // Toggle off / remove reaction
        batch.delete(reactionRef);
        updates[`reactions.${reactType}`] =
          firebase.firestore.FieldValue.increment(-1);
      } else {
        // Add or update reaction
        batch.set(reactionRef, {
          postId: postId,
          userId: userId,
          type: reactType,
          timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        });

        if (prevReactType) {
          updates[`reactions.${prevReactType}`] =
            firebase.firestore.FieldValue.increment(-1);
        }

        updates[`reactions.${reactType}`] =
          firebase.firestore.FieldValue.increment(1);
      }

      batch.update(postRef, updates);
      await batch.commit();

      notify("Post reacted successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  async function countPostShare(postId) {
    const userId = currentUser.id;
    const postRef = getCollection("posts").doc(postId);

    try {
      const sharesQS = await getCollection("shares")
        .where("postId", "==", postId)
        .where("userId", "==", userId)
        .get();

      // If a share record already exists for this user and post, exit early
      if (!sharesQS.empty) return;

      const shareRef = getCollection("shares").doc();
      const batch = db.batch();

      batch.set(shareRef, {
        postId: postId,
        userId: userId,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      });

      batch.update(postRef, {
        shareCount: firebase.firestore.FieldValue.increment(1),
      });

      await batch.commit();

      notify("Share counted successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  async function commentPost(postId, data) {
    try {
      const batch = db.batch();

      const postRef = getCollection("posts").doc(postId);
      const commentRef = getCollection("comments").doc();

      batch.set(commentRef, {
        postId: postId,
        parentId: null,
        authorId: currentUser.id,
        authorName: currentUser.name,
        avatar: currentUser.avatar || null,
        text: data.text,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      });

      batch.update(postRef, {
        commentCount: firebase.firestore.FieldValue.increment(1),
      });

      await batch.commit();

      notify("Comment added successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  async function deletePost(postId) {
    try {
      const postRef = getCollection("posts").doc(postId);
      const batch = db.batch();

      // Query and delete documents in root collections where postId matches
      const [commentsQS, reactionsQS, sharesQS] = await Promise.all([
        getCollection("comments").where("postId", "==", postId).get(),
        getCollection("reactions").where("postId", "==", postId).get(),
        getCollection("shares").where("postId", "==", postId).get(),
      ]);

      commentsQS.docs.forEach((doc) => batch.delete(doc.ref));
      reactionsQS.docs.forEach((doc) => batch.delete(doc.ref));
      sharesQS.docs.forEach((doc) => batch.delete(doc.ref));

      // Delete the post document itself
      batch.delete(postRef);

      // Commit all deletions in a single batch
      await batch.commit();

      await Supabase.deleteStorageItem(`posts/${postId}`);

      notify("Post deleted successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  function loadComments(postId, onLoaded) {
    if (unsubscribe.comments) unsubscribe.comments();
    unsubscribe.comments = getCollection("comments")
      .where("postId", "==", postId)
      .orderBy("timestamp", "desc")
      .onSnapshot(
        (snapshot) => {
          const comments = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));

          onLoaded(comments);
        },
        (error) => handleError(error)
      );
  }

  async function reactComment(commentId, reactType) {
    const userId = currentUser.id;
    const commentRef = getCollection("comments").doc(commentId);

    try {
      const reactionsQS = await getCollection("reactions")
        .where("commentId", "==", commentId)
        .where("userId", "==", userId)
        .get();

      const existingDoc = !reactionsQS.empty ? reactionsQS.docs[0] : null;
      const reactionRef = existingDoc
        ? existingDoc.ref
        : getCollection("reactions").doc();
      const prevReactType = existingDoc ? existingDoc.data().type : null;

      const batch = db.batch();
      const updates = {};

      if (prevReactType === reactType) {
        // Toggle off / remove reaction
        batch.delete(reactionRef);
        updates[`reactions.${reactType}`] =
          firebase.firestore.FieldValue.increment(-1);
      } else {
        // Add or update reaction
        batch.set(reactionRef, {
          commentId: commentId,
          userId: userId,
          type: reactType,
          timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        });

        if (prevReactType) {
          updates[`reactions.${prevReactType}`] =
            firebase.firestore.FieldValue.increment(-1);
        }

        updates[`reactions.${reactType}`] =
          firebase.firestore.FieldValue.increment(1);
      }

      batch.update(commentRef, updates);
      await batch.commit();

      notify("Comment reacted successfully.");
    } catch (error) {
      handleError(error);
    }
  }

  return {
    auth,
    init,
    syncCurrentUser,
    logout,
    getUser,
    loadUser,
    loadUsers,
    setUser,
    isUserFollowed,
    followUser,
    deleteUser,
    setFile,
    getItems,
    loadItems,
    loadItem,
    getItem,
    createPost,
    getPost,
    loadPosts,
    loadPost,
    setPost,
    deletePost,
    reactPost,
    countItemShare: countPostShare,
    commentPost,
    loadComments,
    reactComment,
  };
})();
