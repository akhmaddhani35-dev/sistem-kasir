import { collection, doc, getDocs, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export async function hashPassword(plain: string): Promise<string> {
  const encoded = new TextEncoder().encode(plain);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function seedDatabase(): Promise<{ users: number; items: number }> {
  const userSnapshot = await getDocs(collection(db, "pengguna"));
  const itemSnapshot = await getDocs(collection(db, "barang"));
  let users = 0;
  let items = 0;

  if (userSnapshot.empty) {
    await Promise.all([
      setDoc(doc(db, "pengguna", "admin"), {
        nama: "Admin Berkah Jaya",
        username: "admin",
        password: await hashPassword("admin123"),
        role: "admin",
      }),
      setDoc(doc(db, "pengguna", "kasir"), {
        nama: "Kasir Budi",
        username: "kasir",
        password: await hashPassword("kasir123"),
        role: "kasir",
      }),
    ]);
    users = 2;
  }

  if (itemSnapshot.empty) {
    const barang = [
      ["BRG001", "Gula Pasir 1 kg", 15000, 10],
      ["BRG002", "Beras Premium 5 kg", 72000, 15],
      ["BRG003", "Minyak Goreng 1 Liter", 17000, 20],
      ["BRG004", "Telur Ayam 1 kg", 28000, 12],
      ["BRG005", "Tepung Terigu 1 kg", 12000, 18],
      ["BRG006", "Kopi Bubuk 200 gr", 16000, 14],
      ["BRG007", "Teh Celup Isi 25", 8500, 25],
      ["BRG008", "Garam Dapur 250 gr", 3000, 30],
      ["BRG009", "Kecap Manis 275 ml", 14500, 16],
      ["BRG010", "Mie Instan Goreng", 3500, 50],
    ] as const;

    await Promise.all(
      barang.map(([kode_barang, nama_barang, harga, stok]) =>
        setDoc(doc(db, "barang", kode_barang), { kode_barang, nama_barang, harga, stok }),
      ),
    );
    items = 10;
  }

  return { users, items };
}
