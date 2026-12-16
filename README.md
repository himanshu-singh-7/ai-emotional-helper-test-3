# Ocita — an ai friend for students 

<img width="1328" height="598" alt="image" src="https://github.com/user-attachments/assets/52f18a18-a5d1-4b36-93f4-8ef22fdf2f32" />


Ocita is a ccalm ai friend and emotional helper of  students.

built with React,Tailwind, Framer Motion. Deployed on *vercel + tusro(for database)**, with nvidia_nim for ai api .


## Local development

```bash
cd /ai-emotional-helper
npm install

# Vite only (UI, no model):
npm run dev

# UI + API (needs a nvidia_nim key in .dev.vars):
npm run build
npx wrangler pages dev dist
```

Add the key to `.dev.vars`:

```
nvidia_nim_API_KEY=gsk_your_key_here
```


## Safety

Ocita is a supportivefriend and emotional helper but not a psychologist .
