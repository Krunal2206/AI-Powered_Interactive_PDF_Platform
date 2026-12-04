import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDocs,
  query,
  where,
  orderBy,
  Timestamp,
  serverTimestamp,
  increment,
  Firestore,
} from "firebase/firestore";
import { db } from "@/firebase";
import { ChatMessage } from "@/types/chat";
import { COLLECTIONS } from "@/constants/collections";
import { batchDeleteDocs } from "./batchUtils";

export const addChatMessage = async (
  userId: string,
  documentId: string,
  content: string,
  role: "user" | "assistant",
  firestore: Firestore = db,
) => {
  try {
    const messagesRef = collection(firestore, COLLECTIONS.CHAT_MESSAGES);

    const newMessage: Omit<ChatMessage, "id"> = {
      documentId,
      userId,
      role,
      content,
      createdAt: serverTimestamp() as Timestamp,
    };

    const messageDoc = await addDoc(messagesRef, newMessage);

    if (role == "user") {
      try {
        await updateDoc(doc(firestore, COLLECTIONS.DOCUMENTS, documentId), {
          totalChats: increment(1),
        });
      } catch (counterError) {
        console.error("Error incrementing totalChats:", counterError);
      }
    }

    return messageDoc.id;
  } catch (error) {
    console.error("Error adding chat message:", error);
    throw error;
  }
};

export const getChatHistory = async (
  documentId: string,
  userId: string,
  firestore: Firestore = db,
) => {
  try {
    const messagesRef = collection(firestore, COLLECTIONS.CHAT_MESSAGES);
    const q = query(
      messagesRef,
      where("documentId", "==", documentId),
      where("userId", "==", userId),
      orderBy("createdAt", "asc"),
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as ChatMessage[];
  } catch (error) {
    console.error("Error getting chat history:", error);
    throw error;
  }
};

export async function deleteChatData(
  documentId: string,
  firestore: Firestore = db,
): Promise<void> {
  const messagesQuery = query(
    collection(firestore, COLLECTIONS.CHAT_MESSAGES),
    where("documentId", "==", documentId),
  );
  const messagesSnapshot = await getDocs(messagesQuery);

  await batchDeleteDocs(messagesSnapshot.docs, firestore);
}
