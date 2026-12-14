
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.intent import Intent
from app.models.digital_twin import DigitalTwin
from app.models.simulation_run import SimulationRun
from app.models.user import User

from app.schemas.digital_twin import DigitalTwinResponse
from app.schemas.simulation import SimulationRequest

from app.services.digital_twin_service import (
    generate_digital_twin_model,
)
from app.services.simulation_engine import (
    simulate_infrastructure,
)


router = APIRouter(
    prefix="/digital-twin",
    tags=["Cloud Digital Twin"],
)


# --------------------------------------------------
# 1. CREATE DIGITAL TWIN FROM SAVED INTENT
# --------------------------------------------------

@router.post(
    "/generate/{intent_id}",
    response_model=DigitalTwinResponse,
)
def create_digital_twin(
    intent_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    intent = db.query(Intent).filter(
        Intent.id == intent_id
    ).first()

    if not intent:
        raise HTTPException(
            status_code=404,
            detail="Infrastructure intent not found.",
        )

    try:
        model_data = generate_digital_twin_model(intent)

        twin = DigitalTwin(
            intent_id=intent.id,
            created_by_user_id=current_user.id,
            name=f"{intent.workload} - Digital Twin",
            model_version="1.0",
            model_data=model_data,
        )

        db.add(twin)
        db.commit()
        db.refresh(twin)

        return twin

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to generate Digital Twin.",
        ) from error


# --------------------------------------------------
# 2. GET ALL DIGITAL TWINS CREATED BY CURRENT USER
# --------------------------------------------------

@router.get(
    "/",
    response_model=list[DigitalTwinResponse],
)
def get_my_digital_twins(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    twins = db.query(DigitalTwin).filter(
        DigitalTwin.created_by_user_id == current_user.id
    ).order_by(
        DigitalTwin.id.desc()
    ).all()

    return twins


# --------------------------------------------------
# 3. GET A SINGLE DIGITAL TWIN
# --------------------------------------------------

@router.get(
    "/{twin_id}",
    response_model=DigitalTwinResponse,
)
def get_digital_twin(
    twin_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    twin = db.query(DigitalTwin).filter(
        DigitalTwin.id == twin_id,
        DigitalTwin.created_by_user_id == current_user.id,
    ).first()

    if not twin:
        raise HTTPException(
            status_code=404,
            detail="Digital Twin not found.",
        )

    return twin


# --------------------------------------------------
# 4. RUN DIGITAL TWIN SIMULATION
# --------------------------------------------------

@router.post("/simulate/{twin_id}")
def run_digital_twin_simulation(
    twin_id: int,
    request: SimulationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    twin = db.query(DigitalTwin).filter(
        DigitalTwin.id == twin_id,
        DigitalTwin.created_by_user_id == current_user.id,
    ).first()

    if not twin:
        raise HTTPException(
            status_code=404,
            detail="Digital Twin not found.",
        )

    try:
        inputs = request.model_dump()

        results = simulate_infrastructure(
            model_data=twin.model_data,
            **inputs,
        )

        simulation = SimulationRun(
            digital_twin_id=twin.id,
            created_by_user_id=current_user.id,
            input_data=inputs,
            result_data=results,
        )

        db.add(simulation)
        db.commit()
        db.refresh(simulation)

        return {
            "message": "Simulation completed successfully.",
            "simulation_id": simulation.id,
            "digital_twin_id": twin.id,
            "created_at": simulation.created_at,
            "results": results,
        }

    except ValueError as error:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Simulation failed.",
        ) from error


# --------------------------------------------------
# 5. GET SAVED SIMULATION RESULTS
# --------------------------------------------------

@router.get("/results/{simulation_id}")
def get_simulation_result(
    simulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    simulation = db.query(SimulationRun).filter(
        SimulationRun.id == simulation_id,
        SimulationRun.created_by_user_id == current_user.id,
    ).first()

    if not simulation:
        raise HTTPException(
            status_code=404,
            detail="Simulation result not found.",
        )

    return {
        "simulation_id": simulation.id,
        "digital_twin_id": simulation.digital_twin_id,
        "input_data": simulation.input_data,
        "results": simulation.result_data,
        "created_at": simulation.created_at,
    }
