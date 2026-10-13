# Assessment App

A responsive and interactive **Assessment App** built using React.js and Tailwind CSS. The application allows users to take a timed assessment, answer multiple-choice questions, navigate between questions, and view their final results.

## Technologies Used

- **React.js** – Builds the user interface and reusable components.
- **JavaScript (ES6+)** – Implements assessment logic and application functionality.
- **Tailwind CSS** – Styles the application using utility-first CSS classes.
- **React Hooks (`useReducer`, `useEffect`)** – Manage application state and timer behavior.
- **JSON** – Stores assessment questions and answer options locally.
- **Vite** – Provides the development server and build tools.

## Project Setup Instructions

### Prerequisites

Make sure the following tools are installed on your system:

- Node.js (LTS version recommended)
- npm (included with Node.js)
- Visual Studio Code or another code editor

Verify your installations:

```bash
node -v
npm -v
```

### 1. Create a React Project

Create a new React project using Vite:

```bash
npm create vite@latest assessment-app -- --template react
```

Navigate to the project directory:

```bash
cd assessment-app
```

### 2. Install Dependencies

Install the required project dependencies:

```bash
npm install
```

Install Tailwind CSS and its Vite integration:

```bash
npm install tailwindcss @tailwindcss/vite
```

### 3. Configure Tailwind CSS

Update `vite.config.js`:

```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

Add the following to `src/index.css`:

```css
@import "tailwindcss";
```

Ensure that `src/main.jsx` imports the stylesheet:

```javascript
import './index.css'
```

### 4. Run the Project Locally

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

```
http://localhost:5173
```

The application should now be available in your browser.

## Project Structure

```
assessment-app/
├── public/
├── src/questions.json
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── vite.config.js
└── README.md
```
## Important Implementation Details

### 1. State Management with `useReducer`

The application uses a single `useReducer` hook to manage the assessment state, including:

- Questions and current question index.
- Selected answers.
- Remaining time.
- Assessment status, such as not started, in progress, and completed.

A reducer function handles actions such as starting the assessment, selecting an answer, navigating between questions, updating the timer, and submitting the assessment.
