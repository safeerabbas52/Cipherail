"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MessageSquare,
  Send,
  Sparkles,
  ChevronDown,
  Command,
  Github,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  Trophy,
  User as UserIcon,
  X,
} from "lucide-react";
import { collection, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { uid, cn } from "@/lib/utils";

// ... keep your links array and BrandMark component as they are ...

function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      await addDoc(collection(db, "feedback"), {
        id: uid("fb"),
        message,
        email,
        createdAt: new Date().toISOString(),
        status: "open",
      });
      setSent(true);
      setTimeout(() => { setSent(false); setOpen(false); setMessage(""); }, 2500);
    } catch (err) { 
      console.error(err);
      alert("Could not send feedback."); 
    }
  };

  return (
    // ... rest of FeedbackButton component remains identical ...

