import { GoogleGenAI, Type } from '@google/genai';
import React, { useState } from 'react';
import { Button, Card, Spinner, Form } from 'react-bootstrap';
import toast from 'react-hot-toast';

const API_KEY = import.meta.env.VITE_AI_KEY;
const ai = new GoogleGenAI({ apiKey: API_KEY });

const createNoteFunctionDeclaration = {
    name: 'createNote',
    description: 'creates a note with given title and content',
    parameters: {
        type: Type.OBJECT,
        properties: {
            title: {
                type: Type.STRING,
                description: 'Title of the note (e.g., "Today tasks")',
            },
            content: {
                type: Type.STRING,
                description: 'Content of the note (e.g., "parking a car")',
            },
        },
        required: ['title', 'content'],
    },
};


const findFunctionDeclaration = {
    name: 'findNotes',
    description: 'finds the notes with matching title or even with partial matching title',
    parameters: {
        type: Type.OBJECT,
        properties: {
            title: {
                type: Type.STRING,
                description: 'Title of the note (e.g., "Today tasks")',
            },
        },
        required: ['title'],
    },
};




const Application = () => {
    const [prompt, setPrompt] = useState("");
    const [notes, setNotes] = useState([]);
const [loading, setLoading] = useState(false);
    const [filteredNotes, setFilteredNotes] = useState([]);

    function createNote(note) {
        setNotes(prev => [...prev, note]);
        setFilteredNotes(prev => [...prev, note]);
    }

    function findNotes({ title }) {
        const foundNotes = notes.filter(note => note.title.toLowerCase().includes(title.toLowerCase()));
        setFilteredNotes(foundNotes)
    }

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!prompt.trim()) {
            return toast.error("Please enter a prompt", { position: "top-right" });
        }

        setLoading(true);

        try {
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: {
                    tools: [{ functionDeclarations: [createNoteFunctionDeclaration, findFunctionDeclaration] }],
                },
            });

            if (response.functionCalls?.length > 0) {
                const functionCall = response.functionCalls[0];
                const obj = { createNote, findNotes };
                obj[functionCall.name](functionCall.args);
            }
        } catch (error) {
            console.log('error: ', error);
        } finally {
            setLoading(false);
            setPrompt("");
        }
    };

    return (
        <div className="container my-5" style={{ maxWidth: "800px" }}>
            <h2 className="text-center mb-4">AI Notes Generator</h2>

            <Card className="shadow-sm p-4 mb-5">
                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3">
                        <Form.Label className="fw-semibold">Enter a prompt</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={4}
                            placeholder="e.g., Create a note about meeting tasks..."
                            value={prompt}
                            onChange={e => setPrompt(e.target.value)}
                        />
                    </Form.Group>
                    <div className="d-flex justify-content-end">
                        <Button type="submit" variant="primary" disabled={loading}>
                            {loading ? <Spinner animation="border" size="sm" /> : "Generate Note"}
                        </Button>
                    </div>
                </Form>
            </Card>

            <h4 className="mb-3">Your Notes</h4>
            {filteredNotes.length > 0 ? (
                <div className="d-grid gap-3">
                    {filteredNotes.map((item, index) => (
                        <Card key={index} className="shadow-sm border-0">
                            <Card.Body>
                                <Card.Title className="fw-bold">{item.title}</Card.Title>
                                <Card.Text>{item.content}</Card.Text>
                            </Card.Body>
                        </Card>
                    ))}
                </div>
            ) : (
                <p className="text-muted">No notes yet. Try generating one!</p>
            )}
        </div>
    );
};

export default Application;
