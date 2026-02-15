from fastapi import APIRouter, Depends, HTTPException
from typing import List
import httpx
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models import PubMedCache, User
from schemas import PubMedSearchRequest, PubMedSearchResponse, PubMedArticle
from routers.auth import get_current_user
from config import settings

router = APIRouter()

@router.post("/search", response_model=PubMedSearchResponse)
async def search_pubmed(
    request: PubMedSearchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Search PubMed for medical literature
    Returns relevant articles with metadata
    """
    # Check cache first
    cached = db.query(PubMedCache).filter(
        PubMedCache.query == request.query,
        PubMedCache.expires_at > datetime.utcnow()
    ).first()
    
    if cached and request.use_cache:
        return {
            "query": request.query,
            "total_count": len(cached.results),
            "articles": cached.results,
            "search_date": cached.created_at,
            "cached": True
        }
    
    # Search PubMed
    try:
        esearch_url = f"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
        esearch_params = {
            "db": "pubmed",
            "term": request.query,
            "retmax": request.max_results,
            "retmode": "json",
            "sort": "relevance",
            "tool": settings.PUBMED_TOOL,
            "email": settings.PUBMED_EMAIL
        }
        
        if settings.PUBMED_API_KEY:
            esearch_params["api_key"] = settings.PUBMED_API_KEY
        
        async with httpx.AsyncClient() as client:
            esearch_resp = await client.get(esearch_url, params=esearch_params, timeout=30.0)
            esearch_resp.raise_for_status()
            esearch_data = esearch_resp.json()
        
        id_list = esearch_data.get("esearchresult", {}).get("idlist", [])
        
        if not id_list:
            return {
                "query": request.query,
                "total_count": 0,
                "articles": [],
                "search_date": datetime.utcnow(),
                "cached": False
            }
        
        # Fetch article summaries
        esummary_url = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi"
        esummary_params = {
            "db": "pubmed",
            "id": ",".join(id_list),
            "retmode": "json",
            "tool": settings.PUBMED_TOOL,
            "email": settings.PUBMED_EMAIL
        }
        
        if settings.PUBMED_API_KEY:
            esummary_params["api_key"] = settings.PUBMED_API_KEY
        
        async with httpx.AsyncClient() as client:
            esummary_resp = await client.get(esummary_url, params=esummary_params, timeout=30.0)
            esummary_resp.raise_for_status()
            esummary_data = esummary_resp.json()
        
        # Parse results
        articles = []
        for pmid in id_list:
            article_data = esummary_data.get("result", {}).get(pmid, {})
            
            # Extract authors
            authors = []
            author_list = article_data.get("authors", [])
            for author in author_list:
                name = author.get("name", "")
                if name:
                    authors.append(name)
            
            # Extract publication date
            pub_date = ""
            sortpubdate = article_data.get("sortpubdate", "")
            if sortpubdate:
                # Format: 2024/01/15 00:00
                parts = sortpubdate.split(" ")[0].split("/")
                if len(parts) >= 2:
                    pub_date = f"{parts[0]}-{parts[1]}"
            
            article = {
                "pmid": pmid,
                "title": article_data.get("title", "No title available"),
                "abstract": None,  # Would need separate efetch call
                "authors": authors[:5],  # Limit to first 5 authors
                "journal": article_data.get("fulljournalname", ""),
                "publication_date": pub_date,
                "url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"
            }
            articles.append(article)
        
        # Cache results
        cache_entry = PubMedCache(
            query=request.query,
            results=[article for article in articles],
            expires_at=datetime.utcnow() + timedelta(hours=24)
        )
        db.add(cache_entry)
        db.commit()
        
        return {
            "query": request.query,
            "total_count": len(articles),
            "articles": articles,
            "search_date": datetime.utcnow(),
            "cached": False
        }
        
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=500, detail=f"PubMed API error: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error searching PubMed: {str(e)}")

@router.post("/article/{pmid}")
async def get_article_abstract(
    pmid: str,
    current_user: User = Depends(get_current_user)
):
    """Fetch full article abstract from PubMed"""
    
    try:
        efetch_url = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
        efetch_params = {
            "db": "pubmed",
            "id": pmid,
            "retmode": "xml",
            "tool": settings.PUBMED_TOOL,
            "email": settings.PUBMED_EMAIL
        }
        
        if settings.PUBMED_API_KEY:
            efetch_params["api_key"] = settings.PUBMED_API_KEY
        
        async with httpx.AsyncClient() as client:
            response = await client.get(efetch_url, params=efetch_params, timeout=30.0)
            response.raise_for_status()
            
            # Parse XML
            root = ET.fromstring(response.text)
            
            # Find abstract
            abstract_elem = root.find(".//AbstractText")
            abstract = abstract_elem.text if abstract_elem is not None else "Abstract not available"
            
            return {
                "pmid": pmid,
                "abstract": abstract,
                "url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"
            }
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching article: {str(e)}")