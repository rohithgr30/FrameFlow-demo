# FrameFlow – Wedding Photography Management System

FrameFlow is a full-stack web application designed to help wedding photographers organize projects, events, tasks, deadlines, and team activities in one place.

## Features

- Project creation and management
- Multi-event and standalone wedding projects
- Task management with priorities and status tracking
- Team member management and workload planning
- Calendar for events and deadlines
- Browser-based reminders and notifications
- Excel schedule import with validation and preview
- Project archiving and restoration
- Analytics dashboard with charts and progress tracking

## Technology Stack

### Frontend
- React
- JavaScript
- CSS
- Recharts
- Vite

### Backend
- Node.js
- Express.js
- REST APIs
- SQLite
- better-sqlite3

### Additional Libraries
- Multer
- XLSX

## Installation

Clone the repository:

    git clone https://github.com/rohithgr30/FrameFlow-demo.git

Navigate into the project:

    cd FrameFlow-demo

Install dependencies:

    npm install

Start the backend:

    npm run server

Start the frontend in another terminal:

    npm run dev

## Development Status

FrameFlow is currently under active development.

The application currently uses a local SQLite database.

## Author

Rohith Guniguntla


# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
