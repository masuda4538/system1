// =========================================================
// TODOリスト
//  やることを配列 todos に入れて、変わるたびに localStorage に保存する。
//  todos の中身の例：[{ id: 1700000000000, text: 'ESを書く', done: false }]
// =========================================================

const form = document.getElementById('todo_form');
const input = document.getElementById('todo_input');
const list = document.getElementById('todo_list');
const countText = document.getElementById('todo_count');
const emptyText = document.getElementById('todo_empty');
const clearButton = document.getElementById('todo_clear');
const filterButtons = document.querySelectorAll('.todo_filter');

const STORAGE_KEY = 'miffy_todo';   // 保存するときの名前

let todos = load();
let filter = 'all';   // 'all'（すべて）／'active'（まだ）／'done'（できた）

// 保存してあるものを読みこむ
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];   // 読みこめなかったときは、からっぽから始める
  }
}

// 保存する
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (error) {
    // 保存できない設定のブラウザでは、何もしない（ページを開いているあいだは使える）
  }
}

// 一覧を書きかえる
function draw() {
  list.innerHTML = '';

  const shown = todos.filter(function (todo) {
    if (filter === 'active') { return todo.done === false; }
    if (filter === 'done') { return todo.done === true; }
    return true;
  });

  shown.forEach(function (todo) {
    const li = document.createElement('li');
    li.className = 'todo_item' + (todo.done ? ' is_done' : '');

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'todo_check';
    check.checked = todo.done;
    check.setAttribute('aria-label', todo.text + ' をできたにする');
    check.addEventListener('change', function () {
      todo.done = check.checked;
      save();
      draw();
    });

    const text = document.createElement('span');
    text.className = 'todo_text';
    text.textContent = todo.text;   // textContent なら、入力された文字がそのまま出る（HTMLとして動かない）

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'todo_delete';
    del.textContent = '×';
    del.setAttribute('aria-label', todo.text + ' を消す');
    del.addEventListener('click', function () {
      todos = todos.filter(function (t) { return t.id !== todo.id; });
      save();
      draw();
    });

    li.appendChild(check);
    li.appendChild(text);
    li.appendChild(del);
    list.appendChild(li);
  });

  const doneCount = todos.filter(function (t) { return t.done; }).length;
  countText.textContent = doneCount + ' / ' + todos.length + ' できた';
  emptyText.hidden = shown.length > 0;
  if (todos.length > 0 && shown.length === 0) {
    emptyText.textContent = 'ここに表示するものはありません。';
  } else {
    emptyText.textContent = 'やることはありません。上の欄から追加してください。';
  }
  clearButton.hidden = doneCount === 0;
}

// 追加
form.addEventListener('submit', function (event) {
  event.preventDefault();   // ページが読みこみ直されないようにする
  const text = input.value.trim();
  if (text === '') {
    input.focus();
    return;
  }
  todos.push({ id: Date.now(), text: text, done: false });
  input.value = '';
  save();
  draw();
});

// 表示の切りかえ
filterButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    filter = button.dataset.filter;
    filterButtons.forEach(function (b) {
      b.classList.toggle('is_selected', b === button);
    });
    draw();
  });
});

// できたものをまとめて消す
clearButton.addEventListener('click', function () {
  todos = todos.filter(function (t) { return t.done === false; });
  save();
  draw();
});

draw();
