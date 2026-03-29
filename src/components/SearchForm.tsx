"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type SearchFormProps = {
  initialUsername?: string;
};

export function SearchForm({ initialUsername = "" }: SearchFormProps) {
  const [username, setUsername] = useState(initialUsername);
  const router = useRouter();

  return (
    <form
      className="searchCard"
      onSubmit={(event) => {
        event.preventDefault();
        const normalized = username.trim().replace(/^@/, "");
        if (!normalized) {
          return;
        }

        router.push(`/?username=${encodeURIComponent(normalized)}`);
      }}
    >
      <label className="fieldLabel" htmlFor="github-username">
        GitHub username
      </label>
      <div className="fieldRow">
        <input
          id="github-username"
          className="fieldInput"
          name="username"
          placeholder="torvalds"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <button className="fieldButton" type="submit">
          Generate Portfolio
        </button>
      </div>
    </form>
  );
}
