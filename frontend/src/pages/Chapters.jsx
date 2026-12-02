import { useLocation, useParams } from 'react-router-dom'
import ChapterManager from '../components/chapters/ChapterManager.jsx'

function Chapters() {
  const { subjectId } = useParams()
  const location = useLocation()
  const subjectTitle = location.state?.subjectName || 'Subject'

  return <ChapterManager subjectId={subjectId} subjectTitle={subjectTitle} />
}

export default Chapters
