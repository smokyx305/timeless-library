
"use client";

import { useState } from "react";

const books = [
  { title: "Pride and Prejudice", author: "Jane Austen", level: "B2", genre: "Classics", color: "#d6c29e", letter: "P" },
  { title: "The Great Gatsby", author: "F. Scott Fitzgerald", level: "B2", genre: "Classics", color: "#b6a080", letter: "G" },
  { title: "Jane Eyre", author: "Charlotte Brontë", level: "C1", genre: "Romance", color: "#c7b69c", letter: "J" },
  { title: "Little Women", author: "Louisa May Alcott", level: "B1", genre: "Fiction", color: "#d2c6a7", letter: "L" },
  { title: "The Secret Garden", author: "Frances Hodgson Burnett", level: "B1", genre: "Fiction", color: "#aeb49a", letter: "S" },
  { title: "Dracula", author: "Bram Stoker", level: "C1", genre: "Mystery", color: "#88786c", letter: "D" },
];

export default function Home() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Books");
  const [active, setActive] = useState("Home");
  const [profile, setProfile] = useState("My Profile");

  const filtered = books.filter(book =>
    book.title.toLowerCase().includes(search.toLowerCase()) &&
    (category === "All Books" || book.genre === category)
  );

  return (
    <main className="app">
      <aside className="sidebar">
        <div className="logo">
          <span>✦</span>
          <div><h2>The Golden</h2><small>LIBRARY</small></div>
        </div>

        <p className="label">YOUR LIBRARY</p>
        {["Home", "My Books", "Discover", "Favorites"].map(item => (
          <button key={item} className={`nav ${active === item ? "chosen" : ""}`} onClick={() => setActive(item)}>
            <span>{({Home:"⌂","My Books":"▤",Discover:"⌕",Favorites:"♡"} as Record<string,string>)[item]}</span>
            {item}
          </button>
        ))}

        <p className="label">YOUR JOURNEY</p>
        {["My Vocabulary", "Reading Stats", "Reading Goals"].map(item => (
          <button key={item} className={`nav ${active === item ? "chosen" : ""}`} onClick={() => setActive(item)}>
            <span>✧</span>{item}
          </button>
        ))}

        <div className="profile">
          <div className="avatar">G</div>
          <div><b>{profile}</b><small>Personal library</small></div>
          <select aria-label="Choose profile" value={profile} onChange={e => setProfile(e.target.value)}>
            <option>My Profile</option>
            <option>Brother</option>
            <option>Friend</option>
          </select>
        </div>
      </aside>

      <section className="main">
        <header>
          <span>MY LIBRARY <i>/</i> {active.toUpperCase()}</span>
          <span className="quiet">A quiet day for reading　✦</span>
        </header>

        <section className="hero">
          <div>
            <small className="eyebrow">✦ YOUR PERSONAL READING SANCTUARY</small>
            <h1>Welcome to your<br /><i>Golden Library.</i></h1>
            <p>A little world of stories, knowledge and beautiful words.</p>
          </div>
          <div className="ornament">❧</div>
        </section>

        <section className="stats">
          <div><small>BOOKS IN LIBRARY</small><strong>06</strong><span>Your collection</span></div>
          <div><small>WORDS SAVED</small><strong>00</strong><span>Your vocabulary</span></div>
          <div><small>READING HOURS</small><strong>00</strong><span>Time well spent</span></div>
        </section>

        <section className="continue">
          <div className="eyebrow">PICK UP WHERE YOU LEFT OFF</div>
          <h2>A story awaits you.</h2>
          <p>Your next chapter is only a page away.</p>
          <div className="featured">
            <div className="cover big">
              <span>F. SCOTT FITZGERALD</span>
              <b>THE<br />GREAT<br />GATSBY</b>
              <small>1925 · A NOVEL</small>
            </div>
            <div>
              <small className="eyebrow">B2 · UPPER INTERMEDIATE</small>
              <h3>The Great Gatsby</h3>
              <p>F. Scott Fitzgerald</p>
              <div className="progress"><span /></div>
              <small>38% completed</small>
              <button className="read" onClick={() => alert("قارئ الكتب سنضيفه في الخطوة القادمة 🤎")}>Continue Reading →</button>
            </div>
          </div>
        </section>

        <section className="shelf">
          <div className="heading">
            <div><small className="eyebrow">EXPLORE YOUR COLLECTION</small><h2>The Bookshelf</h2></div>
            <small>{filtered.length} BOOKS</small>
          </div>

          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="⌕  Search titles, authors..." />

          <div className="filters">
            {["All Books", "Classics", "Fiction", "Romance", "Mystery"].map(item => (
              <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>
            ))}
          </div>

          <div className="books">
            {filtered.map(book => (
              <article key={book.title}>
                <div className="cover" style={{background:book.color}}>
                  <div className="frame">
                    <small>THE GOLDEN LIBRARY</small>
                    <b>{book.title}</b>
                    <i>{book.author}</i>
                    <span>✦</span>
                  </div>
                </div>
                <div className="meta">{book.genre}<span>{book.level}</span></div>
                <h3>{book.title}</h3>
                <p>{book.author}</p>
              </article>
            ))}
            {filtered.length === 0 && <p>No books found.</p>}
          </div>
        </section>

        <footer>THE GOLDEN LIBRARY · EST. MMXXVI · READ. LEARN. DISCOVER.</footer>
      </section>
      <style jsx global>{`
        *{box-sizing:border-box}
        body{margin:0;background:#f7f2e8;color:#493d2e;font-family:Georgia,serif}
        button,input,select{font:inherit}
        .app{min-height:100vh;display:flex}
        .sidebar{width:240px;flex-shrink:0;background:#eae0ca;padding:30px 20px;border-right:1px solid #d8cbb0;display:flex;flex-direction:column}
        .logo{display:flex;align-items:center;gap:12px;margin:0 0 50px}
        .logo>span{font-size:35px;color:#98794d}
        .logo h2{font-size:19px;font-weight:normal;font-style:italic;margin:0}
        .logo small{font-size:9px;letter-spacing:5px}
        .label,.eyebrow{font:9px Arial;letter-spacing:2px;color:#927d5e}
        .label{margin:17px 0 12px}
        .nav{border:0;background:none;text-align:left;padding:13px 10px;color:#74654f;cursor:pointer;border-radius:5px;font-size:13px}
        .nav span{display:inline-block;width:30px;font-size:18px}
        .nav.chosen{background:#d9c8a6;color:#463824}
        .profile{margin-top:auto;border-top:1px solid #d4c5a8;padding-top:20px;display:flex;align-items:center;gap:9px;font-size:12px;position:relative}
        .profile small{display:block;color:#8d7d64;margin-top:4px}
        .profile select{position:absolute;right:0;width:35px;opacity:0;cursor:pointer}
        .avatar{width:35px;height:35px;border-radius:50%;background:#a48b63;color:white;display:grid;place-items:center}
        .main{flex:1;min-width:0;max-width:1450px;margin:auto;padding:0 55px}
        header{height:80px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e6ddcc;font:10px Arial;letter-spacing:2px;color:#89795e}
        header i{padding:0 10px;color:#c0ae8b}
        .quiet{font:italic 12px Georgia;letter-spacing:0}
        .hero{display:flex;justify-content:space-between;align-items:center;padding:50px 0 35px}
        .hero h1{font-size:clamp(38px,5vw,61px);font-weight:normal;line-height:1.1;margin:15px 0;letter-spacing:-2px}
        .hero h1 i{color:#987b50}
        .hero p{font-size:14px;color:#87775e}
        .ornament{font-size:120px;color:#d9c8a6;margin-right:8%}
        .stats{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid #e4dac7;border-bottom:1px solid #e4dac7;padding:22px 0;margin-bottom:35px}
        .stats>div{padding:0 25px;border-right:1px solid #e4dac7}
        .stats>div:first-child{padding-left:0}
        .stats>div:last-child{border:0}
        .stats small,.stats span{display:block;font:9px Arial;letter-spacing:1px;color:#99896d}
        .stats strong{display:block;font-size:29px;font-weight:normal;margin:7px 0}
        .stats span{font-size:11px;letter-spacing:0}
        .continue{background:#eee5d3;padding:25px 30px;margin-bottom:45px;border:1px solid #e1d5bd}
        .continue h2,.heading h2{font-size:27px;font-weight:normal;margin:8px 0}
        .continue>p{font-size:12px;color:#89795f}
        .featured{display:flex;gap:25px;align-items:center;margin-top:22px}
        .cover{height:205px;width:145px;flex-shrink:0;padding:10px;background:#d6c29e;box-shadow:4px 5px 9px #77664a35}
        .frame{height:100%;border:1px solid #ffffff85;display:flex;flex-direction:column;justify-content:space-around;align-items:center;text-align:center;padding:12px;color:#54422c}
        .frame small{font:7px Arial;letter-spacing:2px}
        .frame b{font-size:19px;font-weight:normal;line-height:1.25}
        .frame i{font-size:10px}
        .big{background:#bba27b;width:118px;height:175px}
        .big b{text-align:center;font-size:18px;font-weight:normal;line-height:1.25;margin:20px 0}
        .featured h3{font-size:21px;font-weight:normal;margin:10px 0 5px}
        .featured p,.featured>div:last-child>small{font-size:11px;color:#89795f}
        .progress{height:4px;background:#d7cbb4;width:230px;margin:18px 0 7px}
        .progress span{display:block;width:38%;height:100%;background:#987b50}
        .read{display:block;border:1px solid #987b50;color:#634d30;background:transparent;padding:10px 17px;font-size:11px;margin-top:14px;cursor:pointer}
        .heading{display:flex;justify-content:space-between;align-items:end}
        .heading>small{font:9px Arial;letter-spacing:2px;color:#99886b}
        .shelf input{width:100%;border:1px solid #dfd4bf;background:#faf7f0;padding:14px;margin:22px 0 15px;outline:none;color:#44382b;font-size:12px}
        .filters{display:flex;flex-wrap:wrap;gap:9px;margin-bottom:24px}
        .filters button{background:transparent;border:1px solid #e1d6c2;color:#817158;padding:8px 14px;font-size:10px;cursor:pointer}
        .filters button.active{background:#e7dcc5;color:#493a28;border-color:#c7b38d}
        .books{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px 22px}
        .books article{min-width:0}
        .books .cover{width:100%;height:220px}
        .meta{font:9px Arial;letter-spacing:1px;color:#9b896a;display:flex;justify-content:space-between;margin-top:12px}
        .meta span{border:1px solid #d9c9a9;padding:3px 6px}
        .books h3{font-size:16px;font-weight:normal;margin:9px 0 4px}
        .books p{font-size:11px;color:#97866b;margin:0}
        footer{text-align:center;padding:55px 0 25px;font:9px Arial;letter-spacing:3px;color:#ad9b7c}
        @media(max-width:850px){.sidebar{width:185px;padding:25px 12px}.main{padding:0 25px}.books{grid-template-columns:repeat(2,minmax(0,1fr))}.ornament{font-size:75px;margin:0}}
        @media(max-width:600px){.app{display:block}.sidebar{width:100%;padding:15px;border-right:0;border-bottom:1px solid #d8cbb0}.logo{margin:0}.sidebar .label,.sidebar .nav,.profile{display:none}.main{padding:0 17px}header{height:58px}.quiet{display:none}.hero{padding:38px 0 25px}.ornament{display:none}.stats>div{padding:0 8px}.stats small{font-size:7px}.stats strong{font-size:23px}.continue{padding:18px}.books{gap:22px 13px}.books .cover{height:190px}}
      `}</style>
    </main>
  );
}
