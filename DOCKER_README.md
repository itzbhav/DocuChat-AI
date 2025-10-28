# Docker Deployment Guide

## Quick Start

### 1. Setup Environment

Create `.env` file in root:
```bash
GROQ_API_KEY=your_groq_api_key_here
```

### 2. Build and Run

```bash
docker-compose up --build
```

### 3. Access

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

### 4. Stop

```bash
docker-compose down
```

## Commands

```bash
# Run in background
docker-compose up -d

# View logs
docker-compose logs -f

# Rebuild
docker-compose up --build

# Stop and remove everything
docker-compose down -v
```

## Troubleshooting

**Backend won't start?**
```bash
docker-compose logs backend
```

**Frontend can't connect?**
```bash
docker-compose restart
```

**Clear everything and start fresh?**
```bash
docker-compose down -v
docker-compose up --build
```

## Project Structure

```
docuchat-ai/
├── backend/
│   ├── api/
│   ├── db/
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── app/
│   ├── Dockerfile
│   └── package.json
└── docker-compose.yml
```

That's it! 🚀
