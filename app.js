const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const app = express();

// 中间件配置
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
// 静态资源目录（CSS/图片等）
app.use(express.static(path.join(__dirname, 'public')));
// 设置模板引擎
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 连接数据库 (会自动在根目录创建 database.db)
const db = new sqlite3.Database(path.join(__dirname,'./database.db'));

// ================= 重点：修改为你的学号 =================
const STUDENT_ID = '249210134';
// =======================================================

// 初始化数据库表结构
db.serialize(() => {
    // 创建表（如果不存在）
    db.run(`CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nickname TEXT,
        content TEXT,
        likes INTEGER DEFAULT 0
    )`);

    // 尝试添加 likes 字段（如果以前建过表没有该字段，会报错但被忽略）
    db.run("ALTER TABLE messages ADD COLUMN likes INTEGER DEFAULT 0", (err) => {
        // 忽略报错，说明字段已存在
    });
});

// 1. 首页路由 (重定向到学号路径)
app.get('/', (req, res) => {
    res.redirect(`/${STUDENT_ID}`);
});

// 2. 渲染主页 (带学号路径)
app.get(`/${STUDENT_ID}`, (req, res) => {
    db.all("SELECT * FROM messages ORDER BY id DESC", [], (err, rows) => {
        if (err) return res.status(500).send(err.message);
        res.render('index', { messages: rows, studentId: STUDENT_ID });
    });
});

// 3. 提交留言接口
app.post(`/${STUDENT_ID}/submit`, (req, res) => {
    const { nickname, content } = req.body;
    if (!nickname || !content) {
        return res.status(400).send('昵称和内容不能为空');
    }
    db.run("INSERT INTO messages (nickname, content, likes) VALUES (?, ?, 0)",
        [nickname, content], function (err) {
            if (err) return res.status(500).send(err.message);
            res.redirect(`/${STUDENT_ID}`);
        });
});

// 4. 点赞 API 接口
app.post(`/${STUDENT_ID}/api/like/:id`, (req, res) => {
    const messageId = req.params.id;
    // 数据库 likes 字段 +1
    db.run("UPDATE messages SET likes = likes + 1 WHERE id = ?", [messageId], function (err) {
        if (err) return res.status(500).json({ error: err.message });

        // 查询最新点赞数返回给前端
        db.get("SELECT likes FROM messages WHERE id = ?", [messageId], (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, likes: row.likes });
        });
    });
});

// 启动服务
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`服务已启动: http://localhost:${PORT}/${STUDENT_ID}`);
});